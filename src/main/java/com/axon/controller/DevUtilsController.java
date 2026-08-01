package com.axon.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.math.BigInteger;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/devutils")
@CrossOrigin(origins = "*")
public class DevUtilsController {

    public static class CertInspectionResult {
        public boolean ok;
        public String error;
        public String fileName;
        public String certType;
        public boolean isKeyStore;
        public List<String> aliases = new ArrayList<>();
        public String subject;
        public String subjectCn;
        public String subjectOrg;
        public String subjectOu;
        public String issuer;
        public String issuerCn;
        public String validFrom;
        public String validTo;
        public long daysRemaining;
        public String status; // "VALID", "EXPIRING_SOON", "EXPIRED"
        public String serialNumber;
        public String signatureAlgorithm;
        public String publicKeyInfo;
        public String sha256Fingerprint;
        public String sha1Fingerprint;
        public List<String> sans = new ArrayList<>();
    }

    @PostMapping("/cert/inspect")
    public ResponseEntity<CertInspectionResult> inspectCertificate(
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam(value = "pemText", required = false) String pemText,
            @RequestParam(value = "password", required = false) String password) {

        CertInspectionResult result = new CertInspectionResult();
        char[] passChars = (password != null && !password.isEmpty()) ? password.toCharArray() : new char[0];

        try {
            byte[] bytes = null;
            String fileName = "certificate.pem";

            if (file != null && !file.isEmpty()) {
                bytes = file.getBytes();
                fileName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
            } else if (pemText != null && !pemText.isBlank()) {
                bytes = pemText.getBytes();
                fileName = "pasted_certificate.pem";
            } else {
                result.ok = false;
                result.error = "No certificate file or PEM text provided";
                return ResponseEntity.badRequest().body(result);
            }

            result.fileName = fileName;
            String lowerName = fileName.toLowerCase();

            // 1. Try loading as PKCS12 / PFX
            if (lowerName.endsWith(".p12") || lowerName.endsWith(".pfx")) {
                inspectKeyStore(bytes, passChars, "PKCS12", result);
                return ResponseEntity.ok(result);
            }

            // 2. Try loading as JKS / KeyStore
            if (lowerName.endsWith(".jks") || lowerName.endsWith(".keystore")) {
                inspectKeyStore(bytes, passChars, "JKS", result);
                return ResponseEntity.ok(result);
            }

            // 3. Try loading as X.509 PEM / CRT / CER / DER
            try {
                CertificateFactory cf = CertificateFactory.getInstance("X.509");
                X509Certificate cert = (X509Certificate) cf.generateCertificate(new ByteArrayInputStream(bytes));
                if (cert != null) {
                    populateCertDetails(cert, result);
                    result.certType = "X.509 Certificate";
                    result.isKeyStore = false;
                    result.ok = true;
                    return ResponseEntity.ok(result);
                }
            } catch (Exception ignored) {}

            // 4. Fallback attempt: try PKCS12 then JKS auto-detect
            try {
                inspectKeyStore(bytes, passChars, "PKCS12", result);
                if (result.ok) return ResponseEntity.ok(result);
            } catch (Exception ignored) {}

            try {
                inspectKeyStore(bytes, passChars, "JKS", result);
                if (result.ok) return ResponseEntity.ok(result);
            } catch (Exception ignored) {}

            result.ok = false;
            result.error = "Could not parse certificate or KeyStore. If password-protected, verify password.";
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            result.ok = false;
            result.error = "Failed to parse certificate: " + e.getMessage();
            return ResponseEntity.ok(result);
        }
    }

    private void inspectKeyStore(byte[] bytes, char[] password, String type, CertInspectionResult result) throws Exception {
        KeyStore ks = KeyStore.getInstance(type);
        ks.load(new ByteArrayInputStream(bytes), password);

        Enumeration<String> aliasEnum = ks.aliases();
        X509Certificate primaryCert = null;

        while (aliasEnum.hasMoreElements()) {
            String alias = aliasEnum.nextElement();
            result.aliases.add(alias);
            if (primaryCert == null && ks.isCertificateEntry(alias)) {
                primaryCert = (X509Certificate) ks.getCertificate(alias);
            } else if (primaryCert == null && ks.isKeyEntry(alias)) {
                primaryCert = (X509Certificate) ks.getCertificate(alias);
            }
        }

        if (primaryCert != null) {
            populateCertDetails(primaryCert, result);
        } else {
            result.subject = "KeyStore (" + result.aliases.size() + " aliases)";
            result.status = "VALID";
        }

        result.certType = type + " KeyStore";
        result.isKeyStore = true;
        result.ok = true;
    }

    private void populateCertDetails(X509Certificate cert, CertInspectionResult result) {
        result.subject = cert.getSubjectX500Principal().getName();
        result.subjectCn = extractDnPart(result.subject, "CN=");
        result.subjectOrg = extractDnPart(result.subject, "O=");
        result.subjectOu = extractDnPart(result.subject, "OU=");

        result.issuer = cert.getIssuerX500Principal().getName();
        result.issuerCn = extractDnPart(result.issuer, "CN=");

        Instant from = cert.getNotBefore().toInstant();
        Instant to = cert.getNotAfter().toInstant();
        result.validFrom = from.toString();
        result.validTo = to.toString();

        long days = ChronoUnit.DAYS.between(Instant.now(), to);
        result.daysRemaining = days;

        if (days < 0) {
            result.status = "EXPIRED";
        } else if (days <= 30) {
            result.status = "EXPIRING_SOON";
        } else {
            result.status = "VALID";
        }

        result.serialNumber = cert.getSerialNumber().toString(16).toUpperCase();
        result.signatureAlgorithm = cert.getSigAlgName();
        result.publicKeyInfo = cert.getPublicKey().getAlgorithm() + " (" + cert.getPublicKey().getEncoded().length * 8 + "-bit)";

        result.sha256Fingerprint = getFingerprint(cert, "SHA-256");
        result.sha1Fingerprint = getFingerprint(cert, "SHA-1");

        try {
            Collection<List<?>> altNames = cert.getSubjectAlternativeNames();
            if (altNames != null) {
                for (List<?> list : altNames) {
                    if (list.size() >= 2) {
                        result.sans.add(String.valueOf(list.get(1)));
                    }
                }
            }
        } catch (Exception ignored) {}
    }

    private String extractDnPart(String dn, String prefix) {
        if (dn == null) return "N/A";
        for (String part : dn.split(",")) {
            String trimmed = part.trim();
            if (trimmed.toUpperCase().startsWith(prefix.toUpperCase())) {
                return trimmed.substring(prefix.length());
            }
        }
        return "N/A";
    }

    private String getFingerprint(X509Certificate cert, String algorithm) {
        try {
            MessageDigest md = MessageDigest.getInstance(algorithm);
            byte[] der = cert.getEncoded();
            byte[] digest = md.digest(der);
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) {
                if (sb.length() > 0) sb.append(":");
                sb.append(String.format("%02X", b));
            }
            return sb.toString();
        } catch (Exception e) {
            return "N/A";
        }
    }
}
