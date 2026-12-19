package com.employeemanagement.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.employeemanagement.entity.enums.EmploymentStatus;
import com.employeemanagement.entity.enums.EmploymentType;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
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
@Table(
    name = "EMPLOYEE",
    indexes = {
        @Index(name = "IDX_EMP_DEPARTMENT", columnList = "DEPARTMENT_ID"),
        @Index(name = "IDX_EMP_JOINING_DATE", columnList = "JOINING_DATE"),
        @Index(name = "IDX_EMP_STATUS", columnList = "EMPLOYMENT_STATUS")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Employee {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "employee_seq"
    )
    @SequenceGenerator(
        name = "employee_seq",
        sequenceName = "EMPLOYEE_SEQ",
        allocationSize = 1
    )
    @Column(name = "EMPLOYEE_ID")
    private Long employeeId;

    @Column(name = "EMPLOYEE_CODE", unique = true, length = 30)
    private String employeeCode;

    @Column(name = "FIRST_NAME", nullable = false, length = 50)
    private String firstName;

    @Column(name = "LAST_NAME", nullable = false, length = 50)
    private String lastName;

    @Column(name = "EMAIL", nullable = false, unique = true, length = 100)
    private String email;

    @Column(name = "PHONE", length = 20)
    private String phone;

    @Column(name = "DESIGNATION", length = 100)
    private String designation;

    @Column(name = "JOINING_DATE")
    private LocalDate joiningDate;

    @Column(name = "SALARY", precision = 12, scale = 2)
    private BigDecimal salary;

    @Enumerated(EnumType.STRING)
    @Column(name = "EMPLOYMENT_STATUS", length = 30)
    private EmploymentStatus employmentStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "EMPLOYMENT_TYPE", length = 30)
    private EmploymentType employmentType;

    @Column(name = "WORK_LOCATION", length = 100)
    private String workLocation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "DEPARTMENT_ID",
        nullable = false
    )
    private Department department;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "USER_ID", unique = true)
    private User user;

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
        if (this.employmentStatus == null) {
            this.employmentStatus = EmploymentStatus.ACTIVE;
        }
        if (this.employmentType == null) {
            this.employmentType = EmploymentType.FULL_TIME;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
