package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class ZoweDataset {
    private String dsn;                // Data Set Name (e.g. "USERID.COBOL.SRC")
    private String member;             // Member name if PDS (e.g. "HELLO")
    private String dsorg;              // PO, PS, DA, VSAM, etc.
    private String recfm;              // FB, VB, U, etc.
    private int lrecl;                 // 80
    private int blksz;                 // 3120
    private String volser;             // Volume serial
    private String content;            // File/member content text
    private List<String> members;      // List of member names if PDS

    public ZoweDataset() {}

    // --- Getters & Setters ---

    public String getDsn() { return dsn; }
    public void setDsn(String dsn) { this.dsn = dsn; }

    public String getMember() { return member; }
    public void setMember(String member) { this.member = member; }

    public String getDsorg() { return dsorg; }
    public void setDsorg(String dsorg) { this.dsorg = dsorg; }

    public String getRecfm() { return recfm; }
    public void setRecfm(String recfm) { this.recfm = recfm; }

    public int getLrecl() { return lrecl; }
    public void setLrecl(int lrecl) { this.lrecl = lrecl; }

    public int getBlksz() { return blksz; }
    public void setBlksz(int blksz) { this.blksz = blksz; }

    public String getVolser() { return volser; }
    public void setVolser(String volser) { this.volser = volser; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public List<String> getMembers() { return members; }
    public void setMembers(List<String> members) { this.members = members; }
}
