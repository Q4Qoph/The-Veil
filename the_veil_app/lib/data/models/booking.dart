class Booking {
  final String id;
  final String status;
  final double totalAmount;
  final String checkIn;
  final String checkOut;
  final String? propertyTitle;
  final String? propertyNeighborhood;

  Booking({
    required this.id,
    required this.status,
    required this.totalAmount,
    required this.checkIn,
    required this.checkOut,
    this.propertyTitle,
    this.propertyNeighborhood,
  });

  factory Booking.fromJson(Map<String, dynamic> json) {
    return Booking(
      id: json['id'] ?? '',
      status: json['status'] ?? 'pending',
      totalAmount: double.tryParse(json['totalAmount']?.toString() ?? '0') ?? 0,
      checkIn: json['checkIn'] ?? '',
      checkOut: json['checkOut'] ?? '',
      propertyTitle: json['property']?['title'],
      propertyNeighborhood: json['property']?['neighborhood'],
    );
  }

  String get formattedStatus {
    return status.toUpperCase();
  }
}