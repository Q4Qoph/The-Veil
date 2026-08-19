class ApiConfig {
  static const String baseUrl = 'http://localhost:3000'; // Update to your VPS IP later

  // Helper to get full image URL (since backend stores relative paths)
  static String getImageUrl(String path) {
    return '$baseUrl/uploads/$path';
  }
}