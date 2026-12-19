package com.employeemanagement.dto;

import com.employeemanagement.entity.enums.PayrollStatus;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PayrollStatusUpdateRequest {

    @NotNull(message = "Payroll status is required")
    private PayrollStatus status;
}
