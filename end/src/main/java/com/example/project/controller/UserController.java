package com.example.project.controller;

import com.example.project.model.dto.request.LoginRequest;
import com.example.project.model.dto.request.RegisterRequest;
import com.example.project.model.dto.request.UserUpdateRequest;
import com.example.project.model.dto.response.APIResponse;
import com.example.project.model.dto.response.AvatarUploadResponse;
import com.example.project.model.dto.response.LoginResponse;
import com.example.project.model.entity.User;
import com.example.project.service.CloudinaryService;
import com.example.project.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

        private final UserService userService;
        private final CloudinaryService cloudinaryService;

        @PostMapping("/register")
        public ResponseEntity<APIResponse<User>> register(@RequestBody RegisterRequest request) {
                User newUser = userService.register(request);
                return ResponseEntity.status(201).body(
                                new APIResponse<>("Đăng ký tài khoản thành công", newUser, true, 201));
        }

        @PostMapping("/login")
        public ResponseEntity<APIResponse<LoginResponse>> login(@RequestBody LoginRequest request) {
                LoginResponse response = userService.login(request);
                return ResponseEntity.ok(
                                new APIResponse<>("Đăng nhập thành công", response, true, 200));
        }

        @GetMapping("/{userId}")
        public ResponseEntity<APIResponse<User>> getProfile(@PathVariable int userId) {
                User user = userService.getProfile(userId);
                return ResponseEntity.ok(
                                new APIResponse<>("Lấy thông tin tài khoản thành công", user, true, 200));
        }

        @PutMapping("/{userId}")
        public ResponseEntity<APIResponse<User>> updateProfile(
                        @PathVariable int userId,
                        @RequestBody UserUpdateRequest request) {
                User updated = userService.updateProfile(userId, request);
                return ResponseEntity.ok(
                                new APIResponse<>("Cập nhật thông tin cá nhân thành công", updated, true, 200));
        }

        @GetMapping("/me")
        public ResponseEntity<APIResponse<User>> getMe(@AuthenticationPrincipal User currentUser) {
                User user = userService.getProfile(currentUser.getId());
                return ResponseEntity.ok(
                                new APIResponse<>("Lấy thông tin tài khoản thành công", user, true, 200));
        }

        @PutMapping("/me")
        public ResponseEntity<APIResponse<User>> updateMe(
                        @AuthenticationPrincipal User currentUser,
                        @RequestBody UserUpdateRequest request) {
                User updated = userService.updateProfile(currentUser.getId(), request);
                return ResponseEntity.ok(
                                new APIResponse<>("Cập nhật thông tin cá nhân thành công", updated, true, 200));
        }

        @GetMapping("/search/phone")
        public ResponseEntity<APIResponse<User>> searchByPhoneNumber(@RequestParam String phoneNumber) {
                User user = userService.searchByPhoneNumber(phoneNumber);
                return ResponseEntity.ok(
                                new APIResponse<>("Tìm thấy người dùng", user, true, 200));
        }

        @GetMapping("/search/email")
        public ResponseEntity<APIResponse<User>> searchByEmail(@RequestParam String email) {
                User user = userService.searchByEmail(email);
                return ResponseEntity.ok(
                                new APIResponse<>("Tìm thấy người dùng", user, true, 200));
        }

        @GetMapping("/search")
        public ResponseEntity<APIResponse<java.util.List<User>>> searchUsers(
                        @RequestParam String keyword,
                        @AuthenticationPrincipal User currentUser) {
                java.util.List<User> users = userService.searchByUsernameOrFullName(keyword);
                if (currentUser != null) {
                        users = users.stream()
                                        .filter(u -> u.getId() != currentUser.getId())
                                        .collect(java.util.stream.Collectors.toList());
                }
                return ResponseEntity.ok(
                                new APIResponse<>("Tìm kiếm thành công", users, true, 200));
        }

        @PostMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
        public ResponseEntity<APIResponse<AvatarUploadResponse>> uploadAvatar(
                        @AuthenticationPrincipal User currentUser,
                        @RequestPart("file") MultipartFile file) {
                try {
                        // Upload ảnh lên Cloudinary
                        String avatarUrl = cloudinaryService.uploadImage(file, "avatars");

                        // Cập nhật avatarUrl cho user
                        UserUpdateRequest updateRequest = new UserUpdateRequest();
                        updateRequest.setAvatarUrl(avatarUrl);
                        userService.updateProfile(currentUser.getId(), updateRequest);

                        AvatarUploadResponse response = AvatarUploadResponse.builder()
                                        .avatarUrl(avatarUrl)
                                        .build();

                        return ResponseEntity.status(HttpStatus.CREATED)
                                        .body(new APIResponse<>("Upload ảnh đại diện thành công", response, true, 201));
                } catch (IOException e) {
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                                        .body(new APIResponse<>("Lỗi khi upload ảnh: " + e.getMessage(), null, false,
                                                        500));
                } catch (IllegalArgumentException e) {
                        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                        .body(new APIResponse<>("Lỗi: " + e.getMessage(), null, false, 400));
                }
        }
}