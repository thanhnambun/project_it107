package com.example.project.controller;

import com.example.project.model.dto.response.APIResponse;
import com.example.project.model.entity.Notification;
import com.example.project.model.entity.User;
import com.example.project.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<APIResponse<List<Notification>>> getNotifications(@AuthenticationPrincipal User currentUser) {
        List<Notification> notifications = notificationService.getNotificationsForUser(currentUser.getId());
        return ResponseEntity.ok(
                new APIResponse<>("Lấy danh sách thông báo thành công", notifications, true, 200));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<APIResponse<Void>> markAsRead(
            @PathVariable int id,
            @AuthenticationPrincipal User currentUser) {
        notificationService.markAsRead(id, currentUser.getId());
        return ResponseEntity.ok(
                new APIResponse<>("Đã đánh dấu đã đọc", null, true, 200));
    }

    @PutMapping("/read-all")
    public ResponseEntity<APIResponse<Void>> markAllAsRead(@AuthenticationPrincipal User currentUser) {
        notificationService.markAllAsRead(currentUser.getId());
        return ResponseEntity.ok(
                new APIResponse<>("Đã đánh dấu tất cả đã đọc", null, true, 200));
    }
}
