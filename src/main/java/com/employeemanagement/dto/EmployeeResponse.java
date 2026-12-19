package com.employeemanagement.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.employeemanagement.entity.enums.EmploymentStatus;
import com.employeemanagement.entity.enums.EmploymentType;
import com.fasterxml.jackson.annotation.JsonInclude;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class EmployeeResponse {
    private Long employeeId;
    private String employeeCode;
    private String firstName;
    private String lastName;
    private String fullName;
    private String email;
    private String phone;
    private String designation;
    private LocalDate joiningDate;
    private BigDecimal salary;
    private EmploymentStatus employmentStatus;
    private EmploymentType employmentType;
    private String workLocation;
    private Long departmentId;
    private String departmentName;
    private String departmentCode;
    private Long userId;
    private Instant createdAt;
    private Instant updatedAt;
}
