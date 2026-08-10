package com.ericsson.radiostock.dto;

public class RemplacementRequest {

    private IdRef panne;
    private IdRef ancienneCarteInstance;
    private IdRef nouvelleCarteInstance;
    private String siteNom;
    private IdRef technicien;
    private String commentaire;

    public static class IdRef {
        private Integer id;
        public Integer getId() { return id; }
        public void setId(Integer id) { this.id = id; }
    }

    public IdRef getPanne() { return panne; }
    public void setPanne(IdRef panne) { this.panne = panne; }

    public IdRef getAncienneCarteInstance() { return ancienneCarteInstance; }
    public void setAncienneCarteInstance(IdRef ancienneCarteInstance) { this.ancienneCarteInstance = ancienneCarteInstance; }

    public IdRef getNouvelleCarteInstance() { return nouvelleCarteInstance; }
    public void setNouvelleCarteInstance(IdRef nouvelleCarteInstance) { this.nouvelleCarteInstance = nouvelleCarteInstance; }

    public String getSiteNom() { return siteNom; }
    public void setSiteNom(String siteNom) { this.siteNom = siteNom; }

    public IdRef getTechnicien() { return technicien; }
    public void setTechnicien(IdRef technicien) { this.technicien = technicien; }

    public String getCommentaire() { return commentaire; }
    public void setCommentaire(String commentaire) { this.commentaire = commentaire; }
}