class ServiceProvider {
  final String id;
  final String category; // chef, transport, companion, food_bev
  final double hourlyRate;
  final String? bio;
  final List<String> specialties;
  final String verificationStatus; // pending, verified, rejected
  final String? userPhone;
  final String? userEmail;

  ServiceProvider({
    required this.id,
    required this.category,
    required this.hourlyRate,
    this.bio,
    required this.specialties,
    required this.verificationStatus,
    this.userPhone,
    this.userEmail,
  });

  factory ServiceProvider.fromJson(Map<String, dynamic> json) {
    return ServiceProvider(
      id: json['id'] ?? '',
      category: json['category'] ?? 'chef',
      hourlyRate: double.tryParse(json['hourlyRate']?.toString() ?? '0') ?? 0.0,
      bio: json['bio'],
      specialties: (json['specialties'] as List?)?.map((e) => e.toString()).toList() ?? [],
      verificationStatus: json['verificationStatus'] ?? 'pending',
      userPhone: json['user']?['phone'],
      userEmail: json['user']?['email'],
    );
  }

  String get categoryDisplay {
    switch (category.toLowerCase()) {
      case 'chef':
        return 'Resident Chef';
      case 'transport':
      case 'chauffeur':
        return 'VIP Chauffeur & Fleet';
      case 'companion':
        return 'Discreet Companion';
      case 'food_bev':
        return 'Gourmet Delivery';
      default:
        return category.toUpperCase();
    }
  }
}

class AddonOrder {
  final String id;
  final double totalPrice;
  final String? startTime;
  final String? endTime;
  final String? notes;
  final String status; // scheduled, active, completed, cancelled
  final ServiceProvider? provider;

  AddonOrder({
    required this.id,
    required this.totalPrice,
    this.startTime,
    this.endTime,
    this.notes,
    required this.status,
    this.provider,
  });

  factory AddonOrder.fromJson(Map<String, dynamic> json) {
    return AddonOrder(
      id: json['id'] ?? '',
      totalPrice: double.tryParse(json['totalPrice']?.toString() ?? '0') ?? 0.0,
      startTime: json['startTime'],
      endTime: json['endTime'],
      notes: json['notes'],
      status: json['status'] ?? 'scheduled',
      provider: json['provider'] != null ? ServiceProvider.fromJson(json['provider']) : null,
    );
  }
}
