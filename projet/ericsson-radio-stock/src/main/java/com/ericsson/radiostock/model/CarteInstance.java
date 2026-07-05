package com.ericsson.radiostock.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "carte_instance")
public class CarteInstance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, unique = true, length = 100)
    private String sn;

    @ManyToOne
    @JoinColumn(name = "carte_id", nullable = false)
    private Carte carte;

    @ManyToOne
    @JoinColumn(name = "depot_actuel_id")
    private Depot depotActuel;

    @ManyToOne
    @JoinColumn(name = "site_actuel_id")
    private Site siteActuel;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private StatutCarte statut = StatutCarte.EN_STOCK;

    @Column(name = "date_derniere_maj")
    private LocalDateTime dateDerniereMaj;

    @Version
    private Integer version;

    public CarteInstance() {
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getSn() {
        return sn;
    }

    public void setSn(String sn) {
        this.sn = sn;
    }

    public Carte getCarte() {
        return carte;
    }

    public void setCarte(Carte carte) {
        this.carte = carte;
    }

    public Depot getDepotActuel() {
        return depotActuel;
    }

    public void setDepotActuel(Depot depotActuel) {
        this.depotActuel = depotActuel;
    }

    public Site getSiteActuel() {
        return siteActuel;
    }

    public void setSiteActuel(Site siteActuel) {
        this.siteActuel = siteActuel;
    }

    public StatutCarte getStatut() {
        return statut;
    }

    public void setStatut(StatutCarte statut) {
        this.statut = statut;
    }

    public LocalDateTime getDateDerniereMaj() {
        return dateDerniereMaj;
    }

    public void setDateDerniereMaj(LocalDateTime dateDerniereMaj) {
        this.dateDerniereMaj = dateDerniereMaj;
    }

    public Integer getVersion() {
        return version;
    }

    public void setVersion(Integer version) {
        this.version = version;
    }
}