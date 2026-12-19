package com.employeemanagement.security;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import com.employeemanagement.entity.User;

import lombok.Getter;

@Getter
public class UserPrincipal {

    private final Long userId;
    private final String username;
    private final String fullName;
    private final String email;
    private final String role;
    private final boolean enabled;
    private final Collection<? extends GrantedAuthority> authorities;

    public UserPrincipal(User user, String normalizedRole) {
        this.userId = user.getUserId();
        this.username = user.getUsername();
        this.fullName = user.getFullName();
        this.email = user.getEmail();
        this.role = normalizedRole;
        this.enabled = user.isAccountEnabled();
        this.authorities = List.of(new SimpleGrantedAuthority("ROLE_" + normalizedRole));
    }

    public boolean isAdminOrHr() {
        return "ADMIN".equals(role) || "HR".equals(role);
    }

    public boolean isAdmin() {
        return "ADMIN".equals(role);
    }
}
