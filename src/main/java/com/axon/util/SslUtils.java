package com.axon.util;

import javax.net.ssl.*;
import java.net.HttpURLConnection;
import java.net.http.HttpClient;
import java.security.SecureRandom;
import java.security.cert.X509Certificate;
import java.time.Duration;

public class SslUtils {

    private static SSLContext TRUST_ALL_SSL_CONTEXT;

    static {
        try {
            TrustManager[] trustAllCerts = new TrustManager[]{
                new X509TrustManager() {
                    public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
                    public void checkClientTrusted(X509Certificate[] certs, String authType) {}
                    public void checkServerTrusted(X509Certificate[] certs, String authType) {}
                }
            };

            TRUST_ALL_SSL_CONTEXT = SSLContext.getInstance("TLS");
            TRUST_ALL_SSL_CONTEXT.init(null, trustAllCerts, new SecureRandom());
        } catch (Exception e) {
            throw new RuntimeException("Failed to initialize trust-all SSLContext", e);
        }
    }

    /**
     * Returns an SSLContext that trusts all certificates (insecure mode).
     */
    public static SSLContext createTrustAllSslContext() {
        return TRUST_ALL_SSL_CONTEXT;
    }

    /**
     * Creates a java.net.http.HttpClient with optional SSL verification bypass.
     */
    public static HttpClient createHttpClient(boolean disableSslVerification) {
        HttpClient.Builder builder = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .followRedirects(HttpClient.Redirect.ALWAYS);

        if (disableSslVerification) {
            builder.sslContext(createTrustAllSslContext());
        }

        return builder.build();
    }

    /**
     * Configures HttpURLConnection / HttpsURLConnection with optional SSL verification bypass.
     */
    public static void configureConnection(HttpURLConnection conn, boolean disableSslVerification) {
        if (disableSslVerification && conn instanceof HttpsURLConnection) {
            HttpsURLConnection httpsConn = (HttpsURLConnection) conn;
            httpsConn.setSSLSocketFactory(createTrustAllSslContext().getSocketFactory());
            httpsConn.setHostnameVerifier((hostname, session) -> true);
        }
    }

    /**
     * Checks if a Throwable (or any of its causes) is an SSL/TLS certificate error.
     */
    public static boolean isSslException(Throwable throwable) {
        Throwable curr = throwable;
        while (curr != null) {
            String className = curr.getClass().getName();
            String msg = curr.getMessage() != null ? curr.getMessage().toLowerCase() : "";

            if (curr instanceof SSLHandshakeException ||
                curr instanceof SSLPeerUnverifiedException ||
                curr instanceof SSLException ||
                className.contains("SunCertPathBuilderException") ||
                className.contains("CertPathValidatorException") ||
                className.contains("CertificateException") ||
                msg.contains("pkix path building failed") ||
                msg.contains("unable to find valid certification path") ||
                msg.contains("certificate_unknown") ||
                msg.contains("self signed certificate")) {
                return true;
            }
            curr = curr.getCause();
        }
        return false;
    }

    /**
     * Formats a detailed, Postman/Insomnia-style SSL error diagnosis message.
     */
    public static String formatSslErrorMessage(Throwable throwable, String targetUrl) {
        StringBuilder sb = new StringBuilder();
        sb.append("SSL Certificate Verification Failed\n");
        sb.append("-----------------------------------\n");
        if (targetUrl != null && !targetUrl.isBlank()) {
            sb.append("Target URL: ").append(targetUrl).append("\n");
        }

        Throwable cause = throwable;
        String detailedCauseMsg = throwable.getMessage();
        while (cause != null) {
            if (cause.getMessage() != null && !cause.getMessage().isBlank()) {
                detailedCauseMsg = cause.getMessage();
            }
            cause = cause.getCause();
        }

        sb.append("Error Details: ").append(detailedCauseMsg).append("\n\n");
        sb.append("Possible Causes:\n");
        sb.append(" - The target server is using a self-signed SSL/TLS certificate.\n");
        sb.append(" - The certificate was issued by an untrusted or internal Certificate Authority (CA).\n");
        sb.append(" - The server domain name does not match the SSL certificate subject.\n");
        sb.append(" - The SSL certificate has expired or is not yet valid.\n\n");
        sb.append("Postman / Insomnia Solution:\n");
        sb.append(" -> Turn off 'SSL Certificate Verification' (or check 'Ignore SSL Errors') for this request or in Settings to connect securely without strict certificate validation.");

        return sb.toString();
    }
}
