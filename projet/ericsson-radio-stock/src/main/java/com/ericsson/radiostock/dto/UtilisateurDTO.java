package com.ericsson.radiostock.security;

import com.ericsson.radiostock.model.Depot;
import com.ericsson.radiostock.model.Region;
import com.ericsson.radiostock.model.RoleUtilisateur;
import com.ericsson.radiostock.model.Utilisateur;

public class UtilisateurDTO {
    private Integer id;
    private String nom;
    private String prenom;
    private String email;
    private String login;
    private RoleUtilisateur role;
    private Depot depot;
    private Region region;
    private Boolean actif;

    public UtilisateurDTO(Utilisateur u) {
        this.id = u.getId();
        this.nom = u.getNom();
        this.prenom = u.getPrenom();
        this.email = u.getEmail();
        this.login = u.getLogin();
        this.role = u.getRole();
        this.depot = u.getDepot();
        this.region = u.getRegion();
        this.actif = u.getActif();
    }

    public Integer getId() { return id; }
    public String getNom() { return nom; }
    public String getPrenom() { return prenom; }
    public String getEmail() { return email; }
    public String getLogin() { return login; }
    public RoleUtilisateur getRole() { return role; }
    public Depot getDepot() { return depot; }
    public Region getRegion() { return region; }
    public Boolean getActif() { return actif; }
}