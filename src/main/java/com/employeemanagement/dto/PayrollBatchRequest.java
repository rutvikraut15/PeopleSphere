package com.employeemanagement.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PayrollBatchRequest {

    @NotNull(message = "Pay year is required")
    @Min(value = 2020, message = "Pay year must be 2020 or later")
    @Max(value = 2100, message = "Pay year must be 2100 or earlier")
    private Integer payYear;

    @NotNull(message = "Pay month is required")
    @Min(value = 1, message = "Pay month must be between 1 and 12")
    @Max(value = 12, message = "Pay month must be between 1 and 12")
    private Integer payMonth;
}
