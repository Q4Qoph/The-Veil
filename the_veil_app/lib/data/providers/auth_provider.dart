import 'package:riverpod/riverpod.dart';
import 'package:dio/dio.dart';
import '../models/user.dart';
import '../services/api_client.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';



final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier();
});

class AuthState {
  final User? user;
  final bool isLoading;
  final String? error;
  final bool isAuthenticated;

  AuthState({
    this.user,
    this.isLoading = false,
    this.error,
    this.isAuthenticated = false,
  });

  AuthState copyWith({
    User? user,
    bool? isLoading,
    String? error,
    bool? isAuthenticated,
  }) {
    return AuthState(
      user: user ?? this.user,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
    );
  }
}

class AuthNotifier extends StateNotifier<AuthState> {
  AuthNotifier() : super(AuthState());

  final ApiClient _apiClient = ApiClient();
  final _storage = const FlutterSecureStorage();

  Future<void> login(String email, String password) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final response = await _apiClient.dio.post('/auth/login', data: {
        'email': email.trim().toLowerCase(),
        'password': password,
      });
      final token = response.data['token'];
      await _storage.write(key: 'token', value: token);
      await fetchUser();
      state = state.copyWith(isLoading: false, isAuthenticated: true);
    } on DioException catch (e) {
      final msg = e.response?.data['message'] ?? 'Login failed. Try again.';
      state = state.copyWith(isLoading: false, error: msg);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: 'An unexpected error occurred.');
    }
  }

  Future<void> register(String phone, String email, String password, String inviteCode) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final response = await _apiClient.dio.post('/auth/register', data: {
        'phone': phone.trim(),
        'email': email.trim().toLowerCase(),
        'password': password,
        'inviteCode': inviteCode.trim(),
      });
      final token = response.data['token'];
      await _storage.write(key: 'token', value: token);
      await fetchUser();
      state = state.copyWith(isLoading: false, isAuthenticated: true);
    } on DioException catch (e) {
      final msg = e.response?.data['message'] ?? 'Registration failed. Try again.';
      state = state.copyWith(isLoading: false, error: msg);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: 'An unexpected error occurred.');
    }
  }

  Future<void> fetchUser() async {
    try {
      final response = await _apiClient.dio.get('/profiles/me');
      final userData = response.data;
      final user = User.fromJson(userData);
      state = state.copyWith(user: user, isAuthenticated: true);
    } catch (e) {
      // Fetch error handled gracefully
    }
  }

  Future<void> logout() async {
    await _storage.delete(key: 'token');
    state = state.copyWith(user: null, isAuthenticated: false);
  }

  Future<void> checkAuth() async {
    final token = await _storage.read(key: 'token');
    if (token != null) {
      await fetchUser();
      state = state.copyWith(isAuthenticated: true);
    } else {
      state = state.copyWith(isAuthenticated: false);
    }
  }
}