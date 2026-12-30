import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Save } from 'lucide-react';
import AdminLayout from './AdminLayout';

const FIELDS = [
    { key: 'company_name', label: 'Legal Company Name' },
    { key: 'short_name', label: 'Short Brand Name' },
    { key: 'company_number', label: 'UK Company Registration Number' },
    { key: 'registration_jurisdiction', label: 'Registration Jurisdiction' },
    { key: 'office_address', label: 'Registered Office Address', wide: true },
    { key: 'contact_email', label: 'Executive Contact Email', type: 'email' },
    { key: 'whatsapp_number', label: 'WhatsApp / Direct Phone Display' },
    { key: 'whatsapp_link', label: 'WhatsApp URL (https://wa.me/...)', type: 'url' },
    { key: 'business_hours', label: 'Business Hours Label' },
    { key: 'availability_label', label: 'Hero Availability Badge' },
    { key: 'youtube_url', label: 'YouTube Channel URL', type: 'url' },
    { key: 'showreel_url', label: 'Showreel Video / Channel URL', type: 'url' },
];

export default function Settings({ settings = {} }) {
    const { data, setData, patch, processing, errors } = useForm({
        settings: { ...settings },
    });

    const updateField = (key, value) => {
        setData('settings', {
            ...data.settings,
            [key]: value,
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        patch('/admin/settings', { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Global Site Settings"
            subtitle="Changes update the navbar, hero badge, audit desk, footer, and legal pages immediately."
        >
            <Head title="Site Settings | NDC Admin" />

            <form onSubmit={handleSubmit} className="bg-white border border-[#E3E6E2] p-6 md:p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {FIELDS.map((field) => (
                        <div key={field.key} className={`space-y-1.5 ${field.wide ? 'md:col-span-2' : ''}`}>
                            <label htmlFor={field.key} className="block text-[12px] font-semibold text-[#0E1116]">
                                {field.label}
                            </label>
                            <input
                                id={field.key}
                                type={field.type || 'text'}
                                value={data.settings[field.key] || ''}
                                onChange={(e) => updateField(field.key, e.target.value)}
                                className="w-full h-10 px-3 border border-[#E3E6E2] rounded-[3px] text-[14px]"
                            />
                            {errors[`settings.${field.key}`] && (
                                <p className="text-xs text-red-700">{errors[`settings.${field.key}`]}</p>
                            )}
                        </div>
                    ))}
                </div>

                <div className="pt-4 border-t border-[#E3E6E2]">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-6 py-3 rounded-[3px] text-[14px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                    >
                        <Save className="w-4 h-4" />
                        {processing ? 'Saving Settings...' : 'Save Global Settings'}
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
