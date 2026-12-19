package com.employeemanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse {

    private String message;
    private Long userId;
    private String fullName;
    private String username;
    private String email;
    private String role;
    private Long employeeId;
    private String token;
    private long expiresIn;
}
