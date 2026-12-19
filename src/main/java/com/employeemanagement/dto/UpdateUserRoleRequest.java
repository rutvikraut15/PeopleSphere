package com.employeemanagement.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateUserRoleRequest {

    @NotBlank(message = "Role is required")
    @Pattern(regexp = "ADMIN|HR|EMPLOYEE", message = "Role must be ADMIN, HR, or EMPLOYEE")
    private String role;
}
