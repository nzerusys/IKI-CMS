from rest_framework import serializers

from .models import AdminUser, Employee


class AdminUserSerializer(serializers.ModelSerializer):
    role_display = serializers.CharField(source="get_role_display", read_only=True)
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = AdminUser
        fields = [
            "id", "email", "full_name", "role", "role_display",
            "is_active", "date_joined", "employee", "permissions",
        ]
        read_only_fields = ["id", "date_joined"]

    def get_permissions(self, obj):
        return obj.permission_keys()


class AdminUserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(choices=AdminUser.Role.choices)

    class Meta:
        model = AdminUser
        fields = ["email", "full_name", "role", "password", "employee", "is_active"]

    def validate_role(self, value):
        request = self.context.get("request")
        if value == AdminUser.Role.ADMIN:
            if not request or not request.user.is_superuser:
                raise serializers.ValidationError(
                    "Only an administrator can create another administrator."
                )
        return value

    def validate_email(self, value):
        return value.lower().strip()

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = AdminUser(**validated_data)
        user.set_password(password)
        user.save()
        # Signal handles group assignment, but call directly too for safety.
        from .permissions import assign_role_defaults
        assign_role_defaults(user)
        return user


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=8)

    class Meta:
        model = AdminUser
        fields = ["full_name", "role", "is_active", "employee", "password"]

    def validate_role(self, value):
        request = self.context.get("request")
        instance = self.instance
        if value == AdminUser.Role.ADMIN and (not instance or instance.role != AdminUser.Role.ADMIN):
            if not request or not request.user.is_superuser:
                raise serializers.ValidationError(
                    "Only an administrator can promote a user to administrator."
                )
        return value

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        old_role = instance.role
        instance = super().update(instance, validated_data)
        if password:
            instance.set_password(password)
            instance.save()
        if "role" in validated_data and validated_data["role"] != old_role:
            instance.groups.clear()
            from .permissions import assign_role_defaults
            assign_role_defaults(instance)
        return instance


class EmployeeSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    employment_status_display = serializers.CharField(
        source="get_employment_status_display", read_only=True,
    )
    employment_type_display = serializers.CharField(
        source="get_employment_type_display", read_only=True,
    )
    is_currently_engaged = serializers.BooleanField(read_only=True)

    class Meta:
        model = Employee
        fields = [
            "id", "first_name", "middle_name", "last_name", "full_name",
            "email", "phone", "photo", "date_of_birth", "gender",
            "employment_status", "employment_status_display",
            "employment_type", "employment_type_display",
            "position_title", "department",
            "date_hired", "date_departed",
            "current_assignment", "assignment_start", "assignment_end",
            "current_location", "city", "country",
            "cv_file", "contract_file",
            "experiences", "projects", "education", "skills",
            "emergency_contact_name", "emergency_contact_phone",
            "emergency_contact_relation",
            "internal_notes",
            "is_currently_engaged",
            "is_active", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_email(self, value):
        return value.lower().strip()