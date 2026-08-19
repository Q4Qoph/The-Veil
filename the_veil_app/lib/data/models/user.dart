class User {
  final String id;
  final String phone;
  final String email;
  final String tier;
  final bool isAdmin;

  User({
    required this.id,
    required this.phone,
    required this.email,
    required this.tier,
    required this.isAdmin,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    final Map<String, dynamic> userMap =
        (json['user'] is Map) ? Map<String, dynamic>.from(json['user']) : json;

    return User(
      id: userMap['id']?.toString() ?? json['id']?.toString() ?? '',
      phone: userMap['phone']?.toString() ?? json['phone']?.toString() ?? '',
      email: userMap['email']?.toString() ?? json['email']?.toString() ?? '',
      tier: userMap['tier']?.toString() ?? json['tier']?.toString() ?? 'silver',
      isAdmin: userMap['isAdmin'] == true || json['isAdmin'] == true,
    );
  }
}