package com.ericsson.radiostock.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "mouvement")
public class Mouvement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "carte_instance_id", nullable = false)
    private CarteInstance carteInstance;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "type_mouvement", nullable = false)
    private TypeMouvement typeMouvement;

    @ManyToOne
    @JoinColumn(name = "depot_source_id")
    private Depot depotSource;

    @ManyToOne
    @JoinColumn(name = "depot_destination_id")
    private Depot depotDestination;

    @ManyToOne
    @JoinColumn(name = "site_id")
    private Site site;

    @ManyToOne
    @JoinColumn(name = "utilisateur_id", nullable = false)
    private Utilisateur utilisateur;

    @Column(name = "date_mouvement")
    private LocalDateTime dateMouvement;

    @Column(columnDefinition = "TEXT")
    private String commentaire;

    public Mouvement() {
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public CarteInstance getCarteInstance() {
        return carteInstance;
    }

    public void setCarteInstance(CarteInstance carteInstance) {
        this.carteInstance = carteInstance;
    }

    public TypeMouvement getTypeMouvement() {
        return typeMouvement;
    }

    public void setTypeMouvement(TypeMouvement typeMouvement) {
        this.typeMouvement = typeMouvement;
    }

    public Depot getDepotSource() {
        return depotSource;
    }

    public void setDepotSource(Depot depotSource) {
        this.depotSource = depotSource;
    }

    public Depot getDepotDestination() {
        return depotDestination;
    }

    public void setDepotDestination(Depot depotDestination) {
        this.depotDestination = depotDestination;
    }

    public Site getSite() {
        return site;
    }

    public void setSite(Site site) {
        this.site = site;
    }

    public Utilisateur getUtilisateur() {
        return utilisateur;
    }

    public void setUtilisateur(Utilisateur utilisateur) {
        this.utilisateur = utilisateur;
    }

    public LocalDateTime getDateMouvement() {
        return dateMouvement;
    }

    public void setDateMouvement(LocalDateTime dateMouvement) {
        this.dateMouvement = dateMouvement;
    }

    public String getCommentaire() {
        return commentaire;
    }

    public void setCommentaire(String commentaire) {
        this.commentaire = commentaire;
    }
}