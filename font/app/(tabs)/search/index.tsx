import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { searchUsers, User } from '@/services/user';

const TABS = ['Tài khoản'];

export default function SearchAccountScreen() {
  const [selectedTab, setSelectedTab] = useState('Tài khoản');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const router = useRouter();

  const handleSearch = useCallback(async (keyword: string) => {
    if (!keyword.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    try {
      setLoading(true);
      setHasSearched(true);
      const response = await searchUsers(keyword.trim());
      if (response.success && response.data) {
        setSearchResults(response.data);
      } else {
        setSearchResults([]);
      }
    } catch (error: any) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      handleSearch(searchKeyword);
    }, 500); // Debounce 500ms
    console.log(searchKeyword);
    
    return () => clearTimeout(timer);
  }, [searchKeyword, handleSearch]);

  useEffect(() => {
    handleSearch('quang');
  }, [handleSearch]);

  const handleUserPress = (user: User) => {
    router.push({
      pathname: '/search/otherProfile',
      params: { userId: user.id.toString() },
    });
  };

  const renderUserItem = ({ item }: { item: User }) => (
    <TouchableOpacity
      style={styles.itemContainer}
      onPress={() => handleUserPress(item)}
    >
      <Image
        source={{
          uri: item.avatarUrl || 'https://via.placeholder.com/45',
        }}
        style={styles.avatar}
      />
      <View style={styles.textContainer}>
        <Text style={styles.username}>{item.username}</Text>
        {item.fullName && <Text style={styles.name}>{item.fullName}</Text>}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Thanh tìm kiếm */}
      <View style={styles.searchContainer}>
        <TextInput
          placeholder="Tìm kiếm"
          placeholderTextColor="#888"
          style={styles.searchBar}
          value={searchKeyword}
          onChangeText={setSearchKeyword}
          autoFocus
        />
        {loading && (
          <ActivityIndicator
            size="small"
            color="#9333ff"
            style={styles.loader}
          />
        )}
      </View>

      {/* Thanh điều hướng ngang */}
      <View style={styles.tabContainer}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setSelectedTab(tab)}
            style={styles.tabItem}
          >
            <Text
              style={[
                styles.tabText,
                selectedTab === tab && styles.tabTextActive,
              ]}
            >
              {tab}
            </Text>
            {selectedTab === tab && <View style={styles.tabIndicator} />}
          </TouchableOpacity>
        ))}
      </View>

      {selectedTab === 'Tài khoản' && (
        <>
          {hasSearched ? (
            loading ? (
              <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#9333ff" />
                <Text style={styles.loadingText}>Đang tìm kiếm...</Text>
              </View>
            ) : searchResults.length > 0 ? (
              <FlatList
                data={searchResults}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderUserItem}
                ListHeaderComponent={
                  <Text style={styles.resultsHeader}>
                    Tìm thấy {searchResults.length} kết quả
                  </Text>
                }
              />
            ) : (
              <View style={styles.centerContainer}>
                <Text style={styles.emptyText}>Không tìm thấy</Text>
                <Text style={styles.emptySubtext}>
                  Không có người dùng nào khớp với "{searchKeyword}"
                </Text>
              </View>
            )
          ) : (
            <View style={styles.centerContainer}>
              <Text style={styles.placeholderText}>
                Nhập tên hoặc username để tìm kiếm
              </Text>
            </View>
          )}
        </>
      )}

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    marginBottom: 8,
  },
  searchBar: {
    flex: 1,
    height: 40,
    backgroundColor: '#f2f2f2',
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  loader: {
    marginLeft: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderBottomWidth: 0.5,
    borderBottomColor: '#ccc',
    paddingBottom: -12,
    paddingTop: 6,
  },
  tabItem: {
    alignItems: 'center',
  },
  tabText: {
    color: '#777',
    fontSize: 14,
    fontWeight: '500',
    paddingBottom: 6
  },
  tabTextActive: {
    color: '#000',
    fontWeight: '700',
  },
  tabIndicator: {
    marginTop: 4,
    height: 2,
    width: 30,
    backgroundColor: '#000',
    borderRadius: 4
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12
  },
  avatar: {
    width: 45,
    height: 45,
    borderRadius: 50,
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  username: {
    fontWeight: '600',
    fontSize: 15,
  },
  name: {
    fontSize: 13,
    color: '#888',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 50,
  },
  loadingText: {
    marginTop: 10,
    color: '#888',
  },
  resultsHeader: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#888',
    fontSize: 13,
  },
  emptyText: {
    fontWeight: '600',
    fontSize: 16,
    marginTop: 20,
  },
  emptySubtext: {
    color: '#888',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  placeholderText: {
    color: '#888',
    fontSize: 14,
  },
});

