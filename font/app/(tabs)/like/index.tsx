import { useRouter } from 'expo-router';
import React from 'react';
import { Image, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getNotifications, markAsRead } from '../../../services/notification';

export default function YouScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await getNotifications();
      if (res.data) {
        setNotifications(res.data);
      }
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  React.useEffect(() => {
    fetchNotifications();
  }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchNotifications();
  }, []);

  const handleNotificationPress = async (notification: any) => {
    try {
        if (!notification.isRead) {
            await markAsRead(notification.id);
            // Update local state to mark as read
            setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, isRead: true } : n));
        }
        
        // Navigate based on type
        if (notification.type === 'POST_LIKE' || notification.type === 'POST_COMMENT' || notification.type === 'COMMENT_REPLY') {
             if (notification.referenceId) {
                router.push({
                    pathname: '/post/postDetail',
                    params: { postId: notification.referenceId.toString() }
                });
             }
        } else if (notification.type === 'FRIEND_REQUEST' || notification.type === 'FRIEND_ACCEPTED' || notification.type === 'NEW_MESSAGE') {
            // Go to profile of the actor
            router.push({
                pathname: '/(tabs)/search/otherProfile',
                params: { userId: notification.actor.id }
            });
        }
    } catch (e) {
        console.error("Error handling notification press", e);
    }
  };

  const getNotificationText = (notification: any) => {
      const actorName = notification.actor.username;
      switch (notification.type) {
          case 'POST_LIKE':
              return <Text style={styles.mainText}><Text style={styles.username}>{actorName} </Text>liked your post.</Text>;
          case 'POST_COMMENT':
              return <Text style={styles.mainText}><Text style={styles.username}>{actorName} </Text>commented on your post.</Text>;
          case 'COMMENT_REPLY':
              return <Text style={styles.mainText}><Text style={styles.username}>{actorName} </Text>replied to your comment.</Text>;
          case 'FRIEND_REQUEST':
              return <Text style={styles.mainText}><Text style={styles.username}>{actorName} </Text>sent you a friend request.</Text>;
          case 'FRIEND_ACCEPTED':
              return <Text style={styles.mainText}><Text style={styles.username}>{actorName} </Text>accepted your friend request.</Text>;
          default:
              return <Text style={styles.mainText}>{notification.content}</Text>;
      }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={[styles.item, !item.isRead && styles.unreadItem]} 
            onPress={() => handleNotificationPress(item)}
          >
            <Image
              source={{ uri: item.actor.avatarUrl || 'https://via.placeholder.com/50' }}
              style={styles.avatar}
            />
            <View style={styles.textContainer}>
              {getNotificationText(item)}
              <Text style={styles.timeText}>{new Date(item.createdAt).toLocaleDateString()}</Text>
            </View>
            {/* Optional: Add post thumbnail if available in notification data or fetch it */}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
            !loading ? <Text style={styles.emptyText}>No notifications yet.</Text> : null
        }
        ListHeaderComponent={
            <TouchableOpacity style={styles.followRequest} onPress={() => { /* Navigate to Friend Requests Screen if separate */ }}>
              <Text style={styles.followRequestText}>Follow Requests</Text>
            </TouchableOpacity>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  followRequest: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  followRequestText: {
    color: '#007bff',
    fontWeight: '600',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  unreadItem: {
      backgroundColor: '#f0f8ff',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
  },
  mainText: {
    fontSize: 14,
    color: '#222',
  },
  username: {
    fontWeight: 'bold',
  },
  timeText: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  emptyText: {
      textAlign: 'center',
      marginTop: 20,
      color: '#888',
  }
})