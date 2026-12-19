package com.employeemanagement.entity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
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
@Table(name = "DEPARTMENT")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Department {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "department_seq"
    )
    @SequenceGenerator(
        name = "department_seq",
        sequenceName = "DEPARTMENT_SEQ",
        allocationSize = 1
    )
    @Column(name = "DEPARTMENT_ID")
    private Long departmentId;

    @Column(
        name = "DEPARTMENT_NAME",
        nullable = false,
        unique = true,
        length = 100
    )
    private String departmentName;

    @Column(name = "DEPARTMENT_CODE", length = 20)
    private String departmentCode;

    @Column(name = "LOCATION", length = 100)
    private String location;

    @Column(
        name = "DESCRIPTION",
        length = 255
    )
    private String description;

    @Column(name = "CREATED_AT")
    private Instant createdAt;

    @Column(name = "UPDATED_AT")
    private Instant updatedAt;

    @OneToMany(mappedBy = "department", fetch = FetchType.LAZY)
    @Builder.Default
    private List<Employee> employees = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
