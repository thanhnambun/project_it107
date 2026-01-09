import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Friendship,
  getFriendsList,
  getIncomingRequests,
  getOutgoingRequests,
  sendFriendRequest,
  getFollowersByUserId,
  getFollowingByUserId,
} from '@/services/friendship';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getPostsByUserId, Post } from '@/services/post';
import { getProfile, getUserById, User } from '@/services/user';

const PLACEHOLDER_POST_IMAGE = 'https://via.placeholder.com/300';

const numColumns = 3;
const screenWidth = Dimensions.get('window').width;
const imageSize = screenWidth / numColumns;

type FriendshipStatus = 'none' | 'pending' | 'accepted' | 'blocked';

export default function OtherProfile() {
  const params = useLocalSearchParams();
  const userId = params.userId ? parseInt(params.userId as string) : null;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  const [selectedTab, setSelectedTab] = useState('posts');
  const [user, setUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [friendshipStatus, setFriendshipStatus] = useState<FriendshipStatus>('none');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [followers, setFollowers] = useState<User[]>([]);
  const [following, setFollowing] = useState<User[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);
  const postCount = userPosts.length;

  const loadUserPosts = useCallback(async () => {
    if (!userId) return;
    try {
      setPostsLoading(true);
      setPostsError(null);
      const response = await getPostsByUserId(userId);
      if (response.success && response.data) {
        setUserPosts(response.data);
      } else {
        setUserPosts([]);
      }
    } catch (error: any) {
      console.error('Error loading user posts:', error);
      setPostsError(error?.message || 'Không thể tải danh sách bài viết');
      setUserPosts([]);
    } finally {
      setPostsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (userId) {
      loadUserProfile();
      loadCurrentUser();
      loadUserPosts();
      loadFollowData();
    }
  }, [userId, loadUserPosts]);

  useEffect(() => {
    if (user && currentUser) {
      checkFriendshipStatus();
    }
  }, [user, currentUser]);

  const loadUserProfile = async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      const response = await getUserById(userId);
      if (response.success && response.data) {
        setUser(response.data);
      }
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể tải thông tin người dùng');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentUser = async () => {
    try {
      const response = await getProfile();
      if (response.success && response.data) {
        setCurrentUser(response.data);
      }
    } catch (error) {
      console.error('Error loading current user:', error);
    }
  };

  const loadFollowData = async () => {
    if (!userId) return;
    try {
      const [followersRes, followingRes] = await Promise.all([
        getFollowersByUserId(userId),
        getFollowingByUserId(userId)
      ]);
      if (followersRes.success && followersRes.data) {
        setFollowers(followersRes.data);
      }
      if (followingRes.success && followingRes.data) {
        setFollowing(followingRes.data);
      }
    } catch (error) {
      console.error('Error loading follow data:', error);
    }
  };

  const checkFriendshipStatus = async () => {
    if (!user || !currentUser || user.id === currentUser.id) {
      setFriendshipStatus('none');
      return;
    }

    try {
      // Check if they are friends
      const friendsResponse = await getFriendsList();
      if (friendsResponse.success && friendsResponse.data) {
        const isFriend = friendsResponse.data.some((f: Friendship) => 
          (f.requester.id === user.id && f.addressee.id === currentUser.id) ||
          (f.requester.id === currentUser.id && f.addressee.id === user.id)
        );
        if (isFriend) {
          setFriendshipStatus('accepted');
          return;
        }
      }

      // Check incoming requests
      const incomingResponse = await getIncomingRequests();
      if (incomingResponse.success && incomingResponse.data) {
        const hasIncoming = incomingResponse.data.some((f: Friendship) => 
          f.requester.id === user.id && f.addressee.id === currentUser.id
        );
        if (hasIncoming) {
          setFriendshipStatus('pending');
          return;
        }
      }

      // Check outgoing requests
      const outgoingResponse = await getOutgoingRequests();
      if (outgoingResponse.success && outgoingResponse.data) {
        const hasOutgoing = outgoingResponse.data.some((f: Friendship) => 
          f.requester.id === currentUser.id && f.addressee.id === user.id
        );
        if (hasOutgoing) {
          setFriendshipStatus('pending');
          return;
        }
      }

      setFriendshipStatus('none');
    } catch (error) {
      console.error('Error checking friendship status:', error);
      setFriendshipStatus('none');
    }
  };

  const handleSendFriendRequest = async () => {
    if (!user) return;

    try {
      setSendingRequest(true);
      await sendFriendRequest(user.id);
      Alert.alert('Thành công', 'Đã gửi lời mời kết bạn');
      setFriendshipStatus('pending');
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể gửi lời mời kết bạn');
    } finally {
      setSendingRequest(false);
    }
  };

  const handleMessagePress = useCallback(() => {
    if (!user) return;
    router.push({
      pathname: '/(tabs)/home/message',
      params: {
        partnerId: user.id?.toString() ?? '',
        username: user.username ?? '',
        fullName: user.fullName ?? '',
      },
    });
  }, [router, user]);

  const handleOpenPost = useCallback(
    (postId: number) => {
      router.push({
        pathname: '/(tabs)/post/postDetail',
        params: { postId: postId.toString() },
      });
    },
    [router]
  );

  const renderPostItem = useCallback(
    ({ item }: { item: Post }) => {
      const thumbnail = item.mediaItems?.[0]?.mediaUrl;
      const source = thumbnail
        ? { uri: thumbnail }
        : { uri: PLACEHOLDER_POST_IMAGE };

      return (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => handleOpenPost(item.id)}
          style={styles.postWrapper}
        >
          <Image source={source} style={styles.postImage} />
        </TouchableOpacity>
      );
    },
    [handleOpenPost]
  );

  const getButtonText = () => {
    switch (friendshipStatus) {
      case 'accepted':
        return 'Đã là bạn bè';
      case 'pending':
        return 'Đã gửi lời mời';
      default:
        return 'Gửi lời mời';
    }
  };

  const isButtonDisabled = () => {
    return friendshipStatus === 'accepted' || friendshipStatus === 'pending' || sendingRequest;
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <ActivityIndicator size="large" color="#9333ff" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <Text style={styles.errorText}>Không tìm thấy người dùng</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isOwnProfile = currentUser && user.id === currentUser.id;

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top || 10 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back-outline" size={24} color="black" />
        </TouchableOpacity>
        <Text style={styles.username}>{user.username}</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Profile Info */}
      <View style={styles.profileInfo}>
        <Image
          source={{
            uri: user.avatarUrl || 'https://via.placeholder.com/85',
          }}
          style={styles.avatar}
        />
        <View style={styles.stats}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{postCount}</Text>
            <Text style={styles.statLabel}>bài viết</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{followers.length}</Text>
            <Text style={styles.statLabel}>người theo dõi</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{following.length}</Text>
            <Text style={styles.statLabel}>đang theo dõi</Text>
          </View>
        </View>
      </View>

      {/* Bio */}
      <View style={styles.bio}>
        {user.fullName && <Text style={styles.name}>{user.fullName}</Text>}
        {user.bio && <Text style={styles.bioText}>{user.bio}</Text>}
        {user.website && <Text style={styles.link}>🔗 {user.website}</Text>}
      </View>

      {/* Action Buttons */}
      {!isOwnProfile && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.button,
              isButtonDisabled() && styles.buttonDisabled,
            ]}
            onPress={handleSendFriendRequest}
            disabled={isButtonDisabled()}
          >
            {sendingRequest ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text
                style={[
                  styles.buttonText,
                  isButtonDisabled() && styles.buttonTextDisabled,
                ]}
              >
                {getButtonText()}
              </Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={handleMessagePress}>
            <Text style={styles.buttonText}>Nhắn tin</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity onPress={() => setSelectedTab('posts')}>
          <Ionicons
            name="grid-outline"
            size={24}
            color={selectedTab === 'posts' ? '#000' : '#888'}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setSelectedTab('reels')}>
          <Ionicons
            name="film-outline"
            size={24}
            color={selectedTab === 'reels' ? '#000' : '#888'}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setSelectedTab('tagged')}>
          <Ionicons
            name="person-outline"
            size={24}
            color={selectedTab === 'tagged' ? '#000' : '#888'}
          />
        </TouchableOpacity>
      </View>

      {/* Posts Grid */}
      {postsLoading ? (
        <View style={styles.postsLoading}>
          <ActivityIndicator size="large" color="#000" />
        </View>
      ) : (
        <FlatList
          data={userPosts}
          keyExtractor={(item) => item.id.toString()}
          numColumns={numColumns}
          scrollEnabled={false}
          renderItem={renderPostItem}
          contentContainerStyle={
            userPosts.length === 0 ? styles.emptyPostsContainer : undefined
          }
          ListEmptyComponent={
            <Text style={styles.emptyPostsText}>
              {postsError ? postsError : 'Người dùng chưa có bài viết nào.'}
            </Text>
          }
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    flex: 1,
  },
  centerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#9333ff',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  username: {
    fontSize: 18,
    fontWeight: '700',
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 16,
  },
  avatar: {
    width: 85,
    height: 85,
    borderRadius: 50,
  },
  stats: {
    flexDirection: 'row',
    flex: 1,
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 16,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    color: '#555',
  },
  bio: {
    paddingHorizontal: 16,
    marginTop: 12,
  },
  name: {
    fontWeight: '700',
    fontSize: 14,
  },
  bioText: {
    marginTop: 4,
    fontSize: 13,
  },
  link: {
    color: '#00376b',
    marginTop: 4,
    fontSize: 13,
  },
  infoList: {
    marginTop: 12,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  infoLabel: {
    fontSize: 13,
    color: '#666',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#000',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    marginTop: 12,
  },
  button: {
    backgroundColor: '#9333ff',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    width: '48%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#fff',
  },
  buttonTextDisabled: {
    color: '#666',
  },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 0.5,
    borderTopColor: '#ccc',
    marginTop: 14,
    paddingVertical: 8,
  },
  postImage: {
    width: imageSize,
    height: imageSize,
  },
  postWrapper: {
    flex: 1,
    margin: 1,
    width: imageSize,
    maxWidth: imageSize,
  },
  postsLoading: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyPostsContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    width: '100%',
  },
  emptyPostsText: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
  },
});