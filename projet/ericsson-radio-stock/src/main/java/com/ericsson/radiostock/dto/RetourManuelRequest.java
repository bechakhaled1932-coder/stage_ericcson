package com.ericsson.radiostock.dto;

public class RetourManuelRequest {
    private String pn;
    private String sn;
    private String siteOrigine;
    private Boolean faulty;
    private String dateRetour; // format "yyyy-MM-dd", optionnel
    private Integer depotId;
    private Integer utilisateurId;

    public String getPn() { return pn; }
    public void setPn(String pn) { this.pn = pn; }
    public String getSn() { return sn; }
    public void setSn(String sn) { this.sn = sn; }
    public String getSiteOrigine() { return siteOrigine; }
    public void setSiteOrigine(String siteOrigine) { this.siteOrigine = siteOrigine; }
    public Boolean getFaulty() { return faulty; }
    public void setFaulty(Boolean faulty) { this.faulty = faulty; }
    public String getDateRetour() { return dateRetour; }
    public void setDateRetour(String dateRetour) { this.dateRetour = dateRetour; }
    public Integer getDepotId() { return depotId; }
    public void setDepotId(Integer depotId) { this.depotId = depotId; }
    public Integer getUtilisateurId() { return utilisateurId; }
    public void setUtilisateurId(Integer utilisateurId) { this.utilisateurId = utilisateurId; }
}