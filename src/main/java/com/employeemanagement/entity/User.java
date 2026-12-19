package com.employeemanagement.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "USERS")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "user_seq"
    )
    @SequenceGenerator(
        name = "user_seq",
        sequenceName = "USER_SEQ",
        allocationSize = 1
    )
    @Column(name = "USER_ID")
    private Long userId;

    @Column(
        name = "USERNAME",
        nullable = false,
        unique = true,
        length = 50
    )
    private String username;

    @Column(
        name = "FULL_NAME",
        nullable = false,
        length = 100
    )
    private String fullName;

    @Column(
        name = "EMAIL",
        nullable = false,
        unique = true,
        length = 100
    )
    private String email;

    @Column(
        name = "PASSWORD",
        nullable = false,
        length = 255
    )
    private String password;

    @Column(
        name = "ROLE",
        nullable = false,
        length = 20
    )
    private String role;

    @Column(name = "ENABLED")
    private Boolean enabled;

    @Column(name = "CREATED_AT")
    private Instant createdAt;

    @Column(name = "UPDATED_AT")
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
        if (this.enabled == null) {
            this.enabled = Boolean.TRUE;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public boolean isAccountEnabled() {
        return !Boolean.FALSE.equals(this.enabled);
    }
}
