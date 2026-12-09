package com.iskoeats.backend.account;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

// Maps each customer, vendor, or admin record to the user_accounts database table.
@Entity
@Table(
        name = "user_accounts",
        uniqueConstraints = {
            @UniqueConstraint(name = "uk_user_accounts_email", columnNames = "email"),
            @UniqueConstraint(
                    name = "uk_user_accounts_student_number",
                    columnNames = "student_number")
        })
public class UserAccount {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 190)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_role", nullable = false, length = 20)
    private AccountRole role;

    @Column(name = "student_number", length = 50)
    private String studentNumber;

    @Column(name = "stall_name", length = 120)
    private String stallName;

    @Column(name = "account_status", nullable = false, length = 20)
    private String status;

    @Column(name = "verification_status", length = 20)
    private String verification;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    // Keep a no-argument constructor for JPA entity loading.
    protected UserAccount() {}

    // Initialize a new account record with its profile and role-specific fields.
    public UserAccount(
            String name,
            String email,
            String passwordHash,
            AccountRole role,
            String studentNumber,
            String stallName,
            String status,
            String verification) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.studentNumber = studentNumber;
        this.stallName = stallName;
        this.status = status;
        this.verification = verification;
    }

    // Set creation and update timestamps before the record is first inserted.
    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    // Refresh the update timestamp whenever the record changes.
    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    // Return the database identifier assigned to this account.
    public Long getId() {
        return id;
    }

    // Return the account holder's full name.
    public String getName() {
        return name;
    }

    // Return the account's login email.
    public String getEmail() {
        return email;
    }

    // Return the stored password hash for authentication checks.
    public String getPasswordHash() {
        return passwordHash;
    }

    // Return the account's authorization role.
    public AccountRole getRole() {
        return role;
    }

    // Return the student's unique identification number, if present.
    public String getStudentNumber() {
        return studentNumber;
    }

    // Return the vendor's stall name, if present.
    public String getStallName() {
        return stallName;
    }

    // Return the account's current approval status.
    public String getStatus() {
        return status;
    }

    // Return the vendor's verification state, if present.
    public String getVerification() {
        return verification;
    }

    // Return the instant the account was created.
    public Instant getCreatedAt() {
        return createdAt;
    }

    // Apply customer profile and status changes, optionally replacing its password hash.
    public void updateCustomer(
            String name, String email, String studentNumber, String status, String passwordHash) {
        this.name = name;
        this.email = email;
        this.studentNumber = studentNumber;
        this.status = status;
        if (passwordHash != null) {
            this.passwordHash = passwordHash;
        }
    }

    // Apply vendor profile, verification, and status changes with an optional password update.
    public void updateVendor(
            String name,
            String email,
            String stallName,
            String status,
            String verification,
            String passwordHash) {
        this.name = name;
        this.email = email;
        this.stallName = stallName;
        this.status = status;
        this.verification = verification;
        if (passwordHash != null) {
            this.passwordHash = passwordHash;
        }
    }

    // Change the stall name without altering the rest of the vendor profile.
    public void updateStallName(String stallName) {
        this.stallName = stallName;
    }
}
