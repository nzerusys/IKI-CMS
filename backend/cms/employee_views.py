from django.db.models import Q
from rest_framework import status
from rest_framework.decorators import (
    api_view, parser_classes, permission_classes,
)
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Employee
from .permissions import check_perm
from .serializers import EmployeeSerializer

ENGAGED_STATUSES = ["engaged", "on_leave", "on_project"]


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def employee_list_create_view(request):
    if request.method == "GET":
        if err := check_perm(request, "view_employee"):
            return err

        qs = Employee.objects.filter(is_active=True)

        if status_q := request.query_params.get("status"):
            qs = qs.filter(employment_status=status_q)
        if engaged_q := request.query_params.get("engaged"):
            if engaged_q.lower() in ("1", "true", "yes"):
                qs = qs.filter(employment_status__in=ENGAGED_STATUSES)
            else:
                qs = qs.exclude(employment_status__in=ENGAGED_STATUSES)
        q = (request.query_params.get("q") or "").strip()
        if q:
            qs = qs.filter(
                Q(first_name__icontains=q)
                | Q(last_name__icontains=q)
                | Q(email__icontains=q)
                | Q(phone__icontains=q)
                | Q(position_title__icontains=q)
            )
        return Response(EmployeeSerializer(qs, many=True).data)

    # POST
    if err := check_perm(request, "add_employee"):
        return err
    serializer = EmployeeSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def employee_detail_view(request, pk):
    try:
        employee = Employee.objects.get(pk=pk)
    except Employee.DoesNotExist:
        return Response({"detail": "Employee not found."},
                        status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        if err := check_perm(request, "view_employee"):
            return err
        return Response(EmployeeSerializer(employee).data)

    if request.method == "DELETE":
        if err := check_perm(request, "delete_employee"):
            return err
        employee.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    # PATCH / PUT
    if err := check_perm(request, "change_employee"):
        return err
    partial = request.method == "PATCH"
    serializer = EmployeeSerializer(employee, data=request.data, partial=partial)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)