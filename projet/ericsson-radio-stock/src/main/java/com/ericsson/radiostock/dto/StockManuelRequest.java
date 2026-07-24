package com.ericsson.radiostock.dto;

public class StockManuelRequest {
    private String pn;
    private String sn;
    private Integer quantite;
    private Integer depotId;

    public String getPn() { return pn; }
    public void setPn(String pn) { this.pn = pn; }
    public String getSn() { return sn; }
    public void setSn(String sn) { this.sn = sn; }
    public Integer getQuantite() { return quantite; }
    public void setQuantite(Integer quantite) { this.quantite = quantite; }
    public Integer getDepotId() { return depotId; }
    public void setDepotId(Integer depotId) { this.depotId = depotId; }
}