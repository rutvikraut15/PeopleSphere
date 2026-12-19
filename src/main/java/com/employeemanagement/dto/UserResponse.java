package com.employeemanagement.dto;

import java.time.Instant;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {

    private Long userId;
    private String fullName;
    private String username;
    private String email;
    private String role;
    private Boolean enabled;
    private Long employeeId;
    private Instant createdAt;
}
