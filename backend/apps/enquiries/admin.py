from django.contrib import admin
from .models import Enquiry, OutreachEmail, OutreachLead, OutreachSettings


@admin.register(Enquiry)
class EnquiryAdmin(admin.ModelAdmin):
    list_display = ('id', 'full_name', 'phone', 'email', 'company_name', 'status', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('id', 'full_name', 'phone', 'email', 'company_name', 'message')
    readonly_fields = ('created_at', 'updated_at')




@admin.register(OutreachLead)
class OutreachLeadAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'phone', 'segment', 'status', 'review_count', 'last_sent_at', 'next_followup')
    list_filter = ('status', 'segment')
    search_fields = ('name', 'email', 'phone', 'address')
    readonly_fields = ('unsubscribe_token', 'created_at', 'updated_at')


admin.site.register(OutreachSettings)


@admin.register(OutreachEmail)
class OutreachEmailAdmin(admin.ModelAdmin):
    list_display = ('lead', 'step', 'ok', 'sent_at')
    list_filter = ('ok', 'step')
