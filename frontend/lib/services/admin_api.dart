import 'dart:convert';
import 'package:file_picker/file_picker.dart';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

class AdminApi {
  static const baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:5000/api',
  );

  static Future<Map<String, dynamic>> uploadMaterial({
    required String token,
    required String title,
    required String description,
    required double price,
    required int expiryDays,
    PlatformFile? pdfFile,
    PlatformFile? qrImage,
  }) async {
    var request = http.MultipartRequest(
      'POST',
      Uri.parse('$baseUrl/material/upload'),
    );

    request.headers['Authorization'] = 'Bearer $token';
    request.fields['title'] = title;
    request.fields['description'] = description;
    request.fields['price'] = price.toString();
    request.fields['expiryDays'] = expiryDays.toString();

    if (pdfFile != null) {
      if (pdfFile.bytes != null) {
        request.files.add(http.MultipartFile.fromBytes(
          'pdf',
          pdfFile.bytes!,
          filename: pdfFile.name,
          contentType: MediaType('application', 'pdf'),
        ));
      }
    }

    if (qrImage != null) {
      if (qrImage.bytes != null) {
        request.files.add(http.MultipartFile.fromBytes(
          'qr',
          qrImage.bytes!,
          filename: qrImage.name,
          contentType: MediaType('image', 'jpeg'),
        ));
      }
    }

    final streamedResponse = await request.send();
    final response = await http.Response.fromStream(streamedResponse);
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getDashboard(String token) async {
    final response = await http.get(
      Uri.parse('$baseUrl/admin/dashboard'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getMyMaterial(String token) async {
    final response = await http.get(
      Uri.parse('$baseUrl/material/my'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getPendingPayments(String token) async {
    final response = await http.get(
      Uri.parse('$baseUrl/payment/pending'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getAllPayments(String token) async {
    final response = await http.get(
      Uri.parse('$baseUrl/payment/all'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> verifyPayment(
      String token, String paymentId) async {
    final response = await http.put(
      Uri.parse('$baseUrl/payment/verify/$paymentId'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> rejectPayment(
      String token, String paymentId) async {
    final response = await http.put(
      Uri.parse('$baseUrl/payment/reject/$paymentId'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getSalesStats(String token) async {
    final response = await http.get(
      Uri.parse('$baseUrl/payment/stats'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );
    return jsonDecode(response.body);
  }

  static Future<Map<String, dynamic>> getProfile(String token) async {
    final response = await http.get(
      Uri.parse('$baseUrl/admin/profile'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );
    return jsonDecode(response.body);
  }
}
