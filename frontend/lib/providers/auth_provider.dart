import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  String? token;
  String? role;
  bool loading = false;

  bool get isLoggedIn => token != null;

  AuthProvider() {
    loadUser();
  }

  Future<void> registerUser(Map<String, dynamic> data) async {
    loading = true;
    notifyListeners();

    final res = await ApiService.post("auth/user/register", data);

    if (res["token"] == null) {
      loading = false;
      notifyListeners();
      throw Exception(res["message"] ?? "Registration failed");
    }

    token = res["token"];
    role = res["role"];

    await saveUser();

    loading = false;
    notifyListeners();
  }

  Future<void> login(Map<String, dynamic> data) async {
    loading = true;
    notifyListeners();

    final res = await ApiService.post("auth/login", data);

    if (res["token"] == null) {
      loading = false;
      notifyListeners();
      throw Exception(res["message"] ?? "Login failed");
    }

    token = res["token"];
    role = res["role"];

    await saveUser();

    loading = false;
    notifyListeners();
  }

  Future<void> saveUser() async {
    final prefs = await SharedPreferences.getInstance();
    prefs.setString("token", token!);
    prefs.setString("role", role!);
  }

  Future<void> loadUser() async {
    final prefs = await SharedPreferences.getInstance();

    token = prefs.getString("token");
    role = prefs.getString("role");

    notifyListeners();
  }

  Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();

    token = null;
    role = null;

    notifyListeners();
  }
}
