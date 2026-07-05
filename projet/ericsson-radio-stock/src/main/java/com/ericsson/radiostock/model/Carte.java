package com.ericsson.radiostock.model;

import jakarta.persistence.*;

@Entity
@Table(name = "carte")
public class Carte {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, length = 50)
    private String pn;

    @Column(nullable = false, length = 150)
    private String designation;

    @Column(name = "type_technologie", length = 20)
    private String typeTechnologie;

    @Column(columnDefinition = "TEXT")
    private String description;

    public Carte() {
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getPn() {
        return pn;
    }

    public void setPn(String pn) {
        this.pn = pn;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public String getTypeTechnologie() {
        return typeTechnologie;
    }

    public void setTypeTechnologie(String typeTechnologie) {
        this.typeTechnologie = typeTechnologie;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}