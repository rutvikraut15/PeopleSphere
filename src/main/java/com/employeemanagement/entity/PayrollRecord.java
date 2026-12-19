package com.employeemanagement.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.employeemanagement.entity.enums.PayrollStatus;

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
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
    name = "PAYROLL_RECORD",
    uniqueConstraints = {
        @UniqueConstraint(name = "UK_PAYROLL_EMP_PERIOD", columnNames = {"EMPLOYEE_ID", "PAY_YEAR", "PAY_MONTH"})
    },
    indexes = {
        @Index(name = "IDX_PAYROLL_PERIOD", columnList = "PAY_YEAR, PAY_MONTH"),
        @Index(name = "IDX_PAYROLL_STATUS", columnList = "STATUS")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PayrollRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "payroll_seq")
    @SequenceGenerator(name = "payroll_seq", sequenceName = "PAYROLL_SEQ", allocationSize = 1)
    @Column(name = "PAYROLL_ID")
    private Long payrollId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "EMPLOYEE_ID", nullable = false)
    private Employee employee;

    @Column(name = "PAY_YEAR", nullable = false)
    private Integer payYear;

    @Column(name = "PAY_MONTH", nullable = false)
    private Integer payMonth;

    @Column(name = "BASIC_SALARY", nullable = false, precision = 12, scale = 2)
    private BigDecimal basicSalary;

    @Column(name = "ALLOWANCES", nullable = false, precision = 12, scale = 2)
    private BigDecimal allowances;

    @Column(name = "BONUS", nullable = false, precision = 12, scale = 2)
    private BigDecimal bonus;

    @Column(name = "DEDUCTIONS", nullable = false, precision = 12, scale = 2)
    private BigDecimal deductions;

    @Column(name = "GROSS_SALARY", nullable = false, precision = 12, scale = 2)
    private BigDecimal grossSalary;

    @Column(name = "NET_SALARY", nullable = false, precision = 12, scale = 2)
    private BigDecimal netSalary;

    @Enumerated(EnumType.STRING)
    @Column(name = "STATUS", nullable = false, length = 30)
    private PayrollStatus status;

    @Column(name = "PAID_DATE")
    private LocalDate paidDate;

    @Column(name = "NOTES", length = 255)
    private String notes;

    @Column(name = "CREATED_AT", nullable = false)
    private Instant createdAt;

    @Column(name = "UPDATED_AT", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.status == null) {
            this.status = PayrollStatus.DRAFT;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
