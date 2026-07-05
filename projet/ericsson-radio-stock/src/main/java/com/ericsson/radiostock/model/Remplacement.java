package com.ericsson.radiostock.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "remplacement")
public class Remplacement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "panne_id", nullable = false)
    private Panne panne;

    @ManyToOne
    @JoinColumn(name = "ancienne_carte_instance_id", nullable = false)
    private CarteInstance ancienneCarteInstance;

    @ManyToOne
    @JoinColumn(name = "nouvelle_carte_instance_id", nullable = false)
    private CarteInstance nouvelleCarteInstance;

    @ManyToOne
    @JoinColumn(name = "site_id", nullable = false)
    private Site site;

    @ManyToOne
    @JoinColumn(name = "technicien_id", nullable = false)
    private Utilisateur technicien;

    @Column(name = "date_remplacement")
    private LocalDateTime dateRemplacement;

    @Column(columnDefinition = "TEXT")
    private String commentaire;

    public Remplacement() {
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public Panne getPanne() {
        return panne;
    }

    public void setPanne(Panne panne) {
        this.panne = panne;
    }

    public CarteInstance getAncienneCarteInstance() {
        return ancienneCarteInstance;
    }

    public void setAncienneCarteInstance(CarteInstance ancienneCarteInstance) {
        this.ancienneCarteInstance = ancienneCarteInstance;
    }

    public CarteInstance getNouvelleCarteInstance() {
        return nouvelleCarteInstance;
    }

    public void setNouvelleCarteInstance(CarteInstance nouvelleCarteInstance) {
        this.nouvelleCarteInstance = nouvelleCarteInstance;
    }

    public Site getSite() {
        return site;
    }

    public void setSite(Site site) {
        this.site = site;
    }

    public Utilisateur getTechnicien() {
        return technicien;
    }

    public void setTechnicien(Utilisateur technicien) {
        this.technicien = technicien;
    }

    public LocalDateTime getDateRemplacement() {
        return dateRemplacement;
    }

    public void setDateRemplacement(LocalDateTime dateRemplacement) {
        this.dateRemplacement = dateRemplacement;
    }

    public String getCommentaire() {
        return commentaire;
    }

    public void setCommentaire(String commentaire) {
        this.commentaire = commentaire;
    }
}