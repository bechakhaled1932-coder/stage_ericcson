package com.ericsson.radiostock.controller;

import com.ericsson.radiostock.model.Utilisateur;
import com.ericsson.radiostock.repository.UtilisateurRepository;
import com.ericsson.radiostock.security.JwtService;
import com.ericsson.radiostock.security.LoginRequest;
import com.ericsson.radiostock.security.LoginResponse;
import com.ericsson.radiostock.dto.UtilisateurDTO;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(UtilisateurRepository utilisateurRepository,
                          PasswordEncoder passwordEncoder,
                          JwtService jwtService) {
        this.utilisateurRepository = utilisateurRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        var utilisateurOpt = utilisateurRepository.findByLogin(request.getLogin());

        if (utilisateurOpt.isEmpty()) {
            return ResponseEntity.status(401).body("Login ou mot de passe incorrect");
        }

        Utilisateur utilisateur = utilisateurOpt.get();

        if (!passwordEncoder.matches(request.getMotDePasse(), utilisateur.getMotDePasse())) {
            return ResponseEntity.status(401).body("Login ou mot de passe incorrect");
        }

        if (!utilisateur.getActif()) {
            return ResponseEntity.status(403).body("Compte désactivé");
        }

        String token = jwtService.generateToken(utilisateur.getLogin(), utilisateur.getRole().name());
        return ResponseEntity.ok(new LoginResponse(token, utilisateur.getRole().name()));
    }

    @GetMapping("/me")
    public ResponseEntity<UtilisateurDTO> getCurrentUser(Authentication authentication) {
        // Injection de la vérification de sécurité
        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }

        String login = authentication.getName();
        return utilisateurRepository.findByLogin(login)
                .map(u -> ResponseEntity.ok(new UtilisateurDTO(u)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(401).body("Token manquant");
        }
        String token = authHeader.substring(7);
        try {
            var claims = jwtService.extractAllClaimsIgnoringExpiration(token);
            String login = claims.getSubject();

            var utilisateurOpt = utilisateurRepository.findByLogin(login);
            if (utilisateurOpt.isEmpty() || !utilisateurOpt.get().getActif()) {
                return ResponseEntity.status(401).body("Utilisateur introuvable ou inactif");
            }

            Utilisateur utilisateur = utilisateurOpt.get();
            String newToken = jwtService.generateToken(utilisateur.getLogin(), utilisateur.getRole().name());
            return ResponseEntity.ok(new LoginResponse(newToken, utilisateur.getRole().name()));

        } catch (Exception e) {
            return ResponseEntity.status(401).body("Token invalide");
        }
    }

}