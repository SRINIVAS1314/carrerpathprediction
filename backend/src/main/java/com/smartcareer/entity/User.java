package com.smartcareer.entity;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * Application user — email is optional but must be unique when provided.
 */
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    /** Optional; unique when not null */
    @Column(unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    /** Engineering branch code: CSE, IT, ECE, EE, ME, CE, OTHER — updated from assessments or profile. */
    @Column(name = "branch", length = 16)
    private String branch;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    public User() {}

    public User(String name, String email, String password) {
        this.name = name;
        this.email = email;
        this.password = password;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getBranch() { return branch; }
    public void setBranch(String branch) { this.branch = branch; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
