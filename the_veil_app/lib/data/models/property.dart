class PropertyImage {
  final String id;
  final String imageUrl;
  final bool isPrimary;

  PropertyImage({
    required this.id,
    required this.imageUrl,
    required this.isPrimary,
  });

  factory PropertyImage.fromJson(Map<String, dynamic> json) {
    return PropertyImage(
      id: json['id'],
      imageUrl: json['imageUrl'],
      isPrimary: json['isPrimary'] ?? false,
    );
  }
}

class Property {
  final String id;
  final String title;
  final String description;
  final double pricePerNight;
  final double? pricePerHour;
  final String neighborhood;
  final bool isActive;
  final int bedrooms;
  final int bathrooms;
  final int maxGuests;
  final List<String> amenities;
  final List<PropertyImage> images;

  Property({
    required this.id,
    required this.title,
    required this.description,
    required this.pricePerNight,
    this.pricePerHour,
    required this.neighborhood,
    required this.isActive,
    required this.bedrooms,
    required this.bathrooms,
    required this.maxGuests,
    required this.amenities,
    required this.images,
  });

  factory Property.fromJson(Map<String, dynamic> json) {
    return Property(
      id: json['id'],
      title: json['title'],
      description: json['description'],
      pricePerNight: double.tryParse(json['pricePerNight'].toString()) ?? 0,
      pricePerHour: json['pricePerHour'] != null ? double.tryParse(json['pricePerHour'].toString()) : null,
      neighborhood: json['neighborhood'],
      isActive: json['isActive'] ?? true,
      bedrooms: json['bedrooms'] ?? 1,
      bathrooms: json['bathrooms'] ?? 1,
      maxGuests: json['maxGuests'] ?? 2,
      amenities: List<String>.from(json['amenities'] ?? []),
      images: (json['images'] as List?)
          ?.map((e) => PropertyImage.fromJson(e))
          .toList() ?? [],
    );
  }

  String get primaryImage {
    final primary = images.where((img) => img.isPrimary).toList();
    if (primary.isNotEmpty) return primary.first.imageUrl;
    if (images.isNotEmpty) return images.first.imageUrl;
    return '';
  }
}