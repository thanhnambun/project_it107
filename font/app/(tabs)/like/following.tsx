import { getFollowing } from '@/services/friendship';
import { User } from '@/services/user';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function FollowingScreen() {
  const router = useRouter();
  const [following, setFollowing] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchFollowing = async () => {
    try {
      setLoading(true);
      const res = await getFollowing();
      if (res.data) {
        setFollowing(res.data);
      }
    } catch (error) {
      console.error('Failed to fetch following users', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFollowing();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchFollowing();
  };

  const handleUserPress = (user: User) => {
    router.push({
      pathname: '/search/otherProfile',
      params: { userId: user.id.toString() }
    });
  };

  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#000" />
        </View>
      ) : (
        <FlatList
          data={following}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.item} onPress={() => handleUserPress(item)}>
              <Image
                source={{ uri: item.avatarUrl || 'https://via.placeholder.com/50' }}
                style={styles.avatar}
              />
              <View style={styles.textContainer}>
                <Text style={styles.username}>{item.username}</Text>
                {item.fullName && <Text style={styles.fullName}>{item.fullName}</Text>}
              </View>
              <TouchableOpacity 
                style={styles.followingButton}
                onPress={() => {/* Unfollow logic if needed later */}}
              >
                <Text style={styles.followingText}>Following</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>Bạn chưa theo dõi ai.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  username: {
    fontWeight: 'bold',
    fontSize: 15,
  },
  fullName: {
    color: '#666',
    fontSize: 14,
  },
  followingButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  followingText: {
    fontWeight: '600',
    fontSize: 14,
  },
  empty: {
    paddingTop: 50,
    alignItems: 'center',
  },
  emptyText: {
    color: '#888',
    fontSize: 16,
  }
});

