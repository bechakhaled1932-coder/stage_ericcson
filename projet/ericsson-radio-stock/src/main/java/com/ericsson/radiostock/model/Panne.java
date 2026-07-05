package com.ericsson.radiostock.model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "panne")
public class Panne {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "carte_instance_id", nullable = false)
    private CarteInstance carteInstance;

    @Column(name = "date_declaration")
    private LocalDateTime dateDeclaration;

    @Column(columnDefinition = "TEXT")
    private String cause;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private StatutPanne statut = StatutPanne.DECLAREE;

    @ManyToOne
    @JoinColumn(name = "declare_par", nullable = false)
    private Utilisateur declarePar;

    public Panne() {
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

    public LocalDateTime getDateDeclaration() {
        return dateDeclaration;
    }

    public void setDateDeclaration(LocalDateTime dateDeclaration) {
        this.dateDeclaration = dateDeclaration;
    }

    public String getCause() {
        return cause;
    }

    public void setCause(String cause) {
        this.cause = cause;
    }

    public StatutPanne getStatut() {
        return statut;
    }

    public void setStatut(StatutPanne statut) {
        this.statut = statut;
    }

    public Utilisateur getDeclarePar() {
        return declarePar;
    }

    public void setDeclarePar(Utilisateur declarePar) {
        this.declarePar = declarePar;
    }
}