package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class ZoweJob {
    private String jobId;             // JOB01234
    private String jobName;           // MYJOB
    private String owner;             // USERID
    private String status;            // INPUT, ACTIVE, OUTPUT
    private String returnCode;        // CC 0000, ABEND S0C4
    private String phase;             // 1, 2, 3
    private List<ZoweSpoolFile> spoolFiles;

    public ZoweJob() {}

    public static class ZoweSpoolFile {
        private String id;
        private String ddName;         // JESMSGLG, JESJCL, SYSPRINT
        private String stepName;
        private String procStep;
        private int recordCount;
        private String content;

        public ZoweSpoolFile() {}

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }

        public String getDdName() { return ddName; }
        public void setDdName(String ddName) { this.ddName = ddName; }

        public String getStepName() { return stepName; }
        public void setStepName(String stepName) { this.stepName = stepName; }

        public String getProcStep() { return procStep; }
        public void setProcStep(String procStep) { this.procStep = procStep; }

        public int getRecordCount() { return recordCount; }
        public void setRecordCount(int recordCount) { this.recordCount = recordCount; }

        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }
    }

    // --- Getters & Setters ---

    public String getJobId() { return jobId; }
    public void setJobId(String jobId) { this.jobId = jobId; }

    public String getJobName() { return jobName; }
    public void setJobName(String jobName) { this.jobName = jobName; }

    public String getOwner() { return owner; }
    public void setOwner(String owner) { this.owner = owner; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getReturnCode() { return returnCode; }
    public void setReturnCode(String returnCode) { this.returnCode = returnCode; }

    public String getPhase() { return phase; }
    public void setPhase(String phase) { this.phase = phase; }

    public List<ZoweSpoolFile> getSpoolFiles() { return spoolFiles; }
    public void setSpoolFiles(List<ZoweSpoolFile> spoolFiles) { this.spoolFiles = spoolFiles; }
}
