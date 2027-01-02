import React, { useEffect, useRef, useState } from 'react';
import { useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, CalendarPlus, Check, CheckCircle2, Copy, MessageSquare, RotateCcw } from 'lucide-react';
import { toast } from '../lib/toast';

const DRAFT_STORAGE_KEY = 'ndc_audit_draft_v1';

function escapeIcsText(val) {
    return String(val || '')
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\r?\n/g, '\\n');
}

function downloadFollowUpIcs(referenceCode, companyName) {
    const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const safeRef = String(referenceCode || 'NDC').replace(/[^A-Za-z0-9-]/g, '');
    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Nasir Digital Consultancy//Strategy Audit//EN',
        'BEGIN:VEVENT',
        `UID:${safeRef}@ndc-agency.co.uk`,
        `DTSTAMP:${fmt(new Date())}`,
        `DTSTART:${fmt(start)}`,
        `DTEND:${fmt(end)}`,
        `SUMMARY:${escapeIcsText(`NDC Strategy Audit Follow-Up (${safeRef})`)}`,
        `DESCRIPTION:${escapeIcsText(`Expected senior consultant follow-up from ${companyName} for Strategy Audit reference ${safeRef}.`)}`,
        'END:VEVENT',
        'END:VCALENDAR',
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ndc-audit-${safeRef}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success('Calendar reminder downloaded.');
}

const DEFAULT_DISCIPLINES = [
    'Strategic Business Consultancy',
    'Video Production & Post-Production',
    'Graphic Design & Brand Systems',
    'Web & Mobile App Engineering',
    'Full-Funnel Digital Marketing',
];

const DEFAULT_BUSINESS_STAGES = [
    'New Venture / Pre-Launch',
    'Growing SMB (Team 2–15)',
    'Established Business (Team 15–100)',
    'Multi-Branch / Enterprise',
];

const DEFAULT_BUDGET_TIERS = [
    'Under £2,500 (Targeted Audit / Sprint)',
    '£2,500 – £7,500',
    '£7,500 – £20,000',
    '£20,000+ / Full Retainer',
    'Advise after diagnostic call',
];

const DEFAULT_TIMELINES = [
    'Immediate (Next 2 weeks)',
    'Within 30 days',
    'This quarter (60–90 days)',
    'Exploratory planning',
];

const DEFAULT_MODEL_PRESETS = {
    'Diagnostic Sprint': {
        disciplines: ['Strategic Business Consultancy'],
        budget: DEFAULT_BUDGET_TIERS[0],
        timeline: DEFAULT_TIMELINES[0],
    },
    'Flagship Build': {
        disciplines: ['Graphic Design & Brand Systems', 'Web & Mobile App Engineering'],
        budget: DEFAULT_BUDGET_TIERS[2],
        timeline: DEFAULT_TIMELINES[1],
    },
    'Integrated Growth Partner': {
        disciplines: DEFAULT_DISCIPLINES,
        budget: DEFAULT_BUDGET_TIERS[3],
        timeline: DEFAULT_TIMELINES[1],
    },
};

function parseOptionLines(raw, fallback) {
    if (typeof raw !== 'string' || raw.trim() === '') return fallback;
    const lines = raw.split('\n').map((s) => s.trim()).filter(Boolean);
    return lines.length > 0 ? lines : fallback;
}

export default function AuditFunnelForm({ services = [], engagementModels = [], preselectedService = '', preselectedModel = '' }) {
    const { props } = usePage();
    const flash = props.flash || {};
    const site = props.site || {};
    const turnstileSiteKey = props.turnstileSiteKey || null;
    const whatsappLink = site.whatsapp_link || 'https://wa.me/447449728800';

    const DISCIPLINES =
        Array.isArray(services) && services.length > 0
            ? services.map((s) => s.title).filter(Boolean)
            : DEFAULT_DISCIPLINES;

    const BUSINESS_STAGES = parseOptionLines(site.audit_business_stages, DEFAULT_BUSINESS_STAGES);
    const BUDGET_TIERS = parseOptionLines(site.audit_budget_tiers, DEFAULT_BUDGET_TIERS);
    const TIMELINES = parseOptionLines(site.audit_timelines, DEFAULT_TIMELINES);

    const dbModel =
        preselectedModel && Array.isArray(engagementModels)
            ? engagementModels.find((m) => m.name === preselectedModel)
            : null;
    const modelPreset = dbModel
        ? {
              disciplines: Array.isArray(dbModel.default_disciplines) ? dbModel.default_disciplines : [],
              budget: dbModel.default_budget_tier || BUDGET_TIERS[1] || BUDGET_TIERS[0],
              timeline: dbModel.default_timeline || TIMELINES[1] || TIMELINES[0],
          }
        : DEFAULT_MODEL_PRESETS[preselectedModel] || null;

    const matchedPreselect = preselectedService
        ? DISCIPLINES.find((d) => d === preselectedService) ||
          services.find((s) => s.slug === preselectedService)?.title ||
          ''
        : '';

    const initialDisciplines = matchedPreselect
        ? [matchedPreselect]
        : modelPreset
          ? modelPreset.disciplines.filter((d) => DISCIPLINES.includes(d)).length > 0
              ? modelPreset.disciplines.filter((d) => DISCIPLINES.includes(d))
              : [DISCIPLINES[0]]
          : [DISCIPLINES[0]];

    const resolvedBudget =
        modelPreset && BUDGET_TIERS.includes(modelPreset.budget)
            ? modelPreset.budget
            : BUDGET_TIERS[1] || BUDGET_TIERS[0];
    const resolvedTimeline =
        modelPreset && TIMELINES.includes(modelPreset.timeline)
            ? modelPreset.timeline
            : TIMELINES[1] || TIMELINES[0];

    const [step, setStep] = useState(1);
    const [stepError, setStepError] = useState('');
    const [copied, setCopied] = useState(false);
    const [draftRestored, setDraftRestored] = useState(false);
    const draftHydratedRef = useRef(false);
    const turnstileContainerRef = useRef(null);
    const turnstileWidgetIdRef = useRef(null);

    const { data, setData, post, processing, errors, reset } = useForm({
        full_name: '',
        email: '',
        company_name: '',
        website_url: '',
        whatsapp_phone: '',
        business_stage: BUSINESS_STAGES[1] || BUSINESS_STAGES[0],
        selected_disciplines: initialDisciplines,
        budget_tier: resolvedBudget,
        timeline: resolvedTimeline,
        brief: preselectedModel ? `Engagement interest: ${preselectedModel}. ` : '',
        preferred_channel: 'email',
        company_fax: '',
        cf_turnstile_response: '',
        _form_started_at: Date.now(),
    });

    // Restore draft from localStorage once on mount (if no preselected preset overrides it)
    useEffect(() => {
        if (flash.reference_code) {
            try {
                localStorage.removeItem(DRAFT_STORAGE_KEY);
            } catch {
                // ignore storage errors
            }
            draftHydratedRef.current = true;
            return;
        }
        try {
            const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
            if (!raw) {
                draftHydratedRef.current = true;
                return;
            }
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                const hasContent =
                    (typeof parsed.brief === 'string' && parsed.brief.trim().length > 0) ||
                    (typeof parsed.full_name === 'string' && parsed.full_name.trim().length > 0) ||
                    (typeof parsed.email === 'string' && parsed.email.trim().length > 0);
                if (hasContent && !preselectedService && !preselectedModel) {
                    setData((prev) => ({
                        ...prev,
                        full_name: typeof parsed.full_name === 'string' ? parsed.full_name : prev.full_name,
                        email: typeof parsed.email === 'string' ? parsed.email : prev.email,
                        company_name: typeof parsed.company_name === 'string' ? parsed.company_name : prev.company_name,
                        website_url: typeof parsed.website_url === 'string' ? parsed.website_url : prev.website_url,
                        whatsapp_phone: typeof parsed.whatsapp_phone === 'string' ? parsed.whatsapp_phone : prev.whatsapp_phone,
                        business_stage: BUSINESS_STAGES.includes(parsed.business_stage) ? parsed.business_stage : prev.business_stage,
                        selected_disciplines: Array.isArray(parsed.selected_disciplines) && parsed.selected_disciplines.length > 0
                            ? parsed.selected_disciplines.filter((d) => DISCIPLINES.includes(d))
                            : prev.selected_disciplines,
                        budget_tier: BUDGET_TIERS.includes(parsed.budget_tier) ? parsed.budget_tier : prev.budget_tier,
                        timeline: TIMELINES.includes(parsed.timeline) ? parsed.timeline : prev.timeline,
                        brief: typeof parsed.brief === 'string' ? parsed.brief : prev.brief,
                        preferred_channel: ['email', 'whatsapp', 'call'].includes(parsed.preferred_channel)
                            ? parsed.preferred_channel
                            : prev.preferred_channel,
                    }));
                    setDraftRestored(true);
                }
            }
        } catch {
            // ignore corrupted draft
        } finally {
            draftHydratedRef.current = true;
        }
    }, []);

    // Debounced auto-save draft (excludes honeypot, captcha token & form timer)
    useEffect(() => {
        if (!draftHydratedRef.current || flash.reference_code) return;
        const timer = setTimeout(() => {
            try {
                const payload = {
                    full_name: data.full_name,
                    email: data.email,
                    company_name: data.company_name,
                    website_url: data.website_url,
                    whatsapp_phone: data.whatsapp_phone,
                    business_stage: data.business_stage,
                    selected_disciplines: data.selected_disciplines,
                    budget_tier: data.budget_tier,
                    timeline: data.timeline,
                    brief: data.brief,
                    preferred_channel: data.preferred_channel,
                };
                if (payload.brief.trim() || payload.full_name.trim() || payload.email.trim()) {
                    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
                }
            } catch {
                // ignore quota/private mode errors
            }
        }, 450);
        return () => clearTimeout(timer);
    }, [
        data.full_name,
        data.email,
        data.company_name,
        data.website_url,
        data.whatsapp_phone,
        data.business_stage,
        data.selected_disciplines,
        data.budget_tier,
        data.timeline,
        data.brief,
        data.preferred_channel,
        flash.reference_code,
    ]);

    const clearDraft = () => {
        try {
            localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
            // ignore storage errors
        }
        reset();
        setStep(1);
        setDraftRestored(false);
        toast.info('Saved draft cleared.');
    };

    useEffect(() => {
        if (!turnstileSiteKey || step !== 3 || !turnstileContainerRef.current) return;
        let cancelled = false;

        const mountWidget = () => {
            if (cancelled || !window.turnstile || !turnstileContainerRef.current) return;
            if (turnstileWidgetIdRef.current !== null) return;
            turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
                sitekey: turnstileSiteKey,
                callback: (token) => setData('cf_turnstile_response', token),
                'expired-callback': () => setData('cf_turnstile_response', ''),
                'error-callback': () => setData('cf_turnstile_response', ''),
            });
        };

        if (window.turnstile) {
            mountWidget();
        } else {
            const existing = document.querySelector('script[data-ndc-turnstile="1"]');
            if (existing) {
                existing.addEventListener('load', mountWidget, { once: true });
            } else {
                const script = document.createElement('script');
                script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
                script.async = true;
                script.defer = true;
                script.dataset.ndcTurnstile = '1';
                script.addEventListener('load', mountWidget, { once: true });
                document.head.appendChild(script);
            }
        }

        return () => {
            cancelled = true;
            if (window.turnstile && turnstileWidgetIdRef.current !== null) {
                try {
                    window.turnstile.remove(turnstileWidgetIdRef.current);
                } catch {
                    // ignore cleanup failure
                }
                turnstileWidgetIdRef.current = null;
            }
        };
    }, [turnstileSiteKey, step]);

    const toggleDiscipline = (discipline) => {
        const exists = data.selected_disciplines.includes(discipline);
        if (exists) {
            setData(
                'selected_disciplines',
                data.selected_disciplines.filter((item) => item !== discipline)
            );
        } else {
            setData('selected_disciplines', [...data.selected_disciplines, discipline]);
        }
    };

    const nextStep = (e) => {
        if (e) e.preventDefault();
        setStepError('');
        if (step === 1) {
            if (!data.selected_disciplines.length) {
                setStepError('Select at least one discipline so we assign the right consultant.');
                return;
            }
            setStep(2);
            return;
        }
        if (step === 2) {
            if (data.brief.trim().length < 20) {
                setStepError('Please share at least 20 characters summarizing your business goals or challenge.');
                return;
            }
            setStep(3);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (step < 3) {
            nextStep();
            return;
        }
        setStepError('');
        post('/audit', {
            preserveScroll: true,
            onSuccess: () => {
                try {
                    localStorage.removeItem(DRAFT_STORAGE_KEY);
                } catch {
                    // ignore
                }
                setDraftRestored(false);
                reset('brief', 'company_fax', 'cf_turnstile_response');
                toast.success('Strategy Audit brief submitted.');
            },
            onError: (errs) => {
                if (window.turnstile && turnstileWidgetIdRef.current !== null) {
                    try {
                        window.turnstile.reset(turnstileWidgetIdRef.current);
                    } catch {
                        // ignore reset failure
                    }
                    setData('cf_turnstile_response', '');
                }
                if (errs.selected_disciplines || errs.business_stage) setStep(1);
                else if (errs.brief || errs.budget_tier || errs.timeline) setStep(2);
                else setStep(3);
            },
        });
    };

    const copyRef = async (code) => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            toast.success(`Reference code ${code} copied.`);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // clipboard unavailable in restricted context
        }
    };

    if (flash.reference_code) {
        const whatsappMsg = encodeURIComponent(
            `Hello NDC Team, I have submitted a Strategy Audit brief. Reference Code: ${flash.reference_code}.`
        );

        return (
            <div className="ndc-panel-enter bg-white border border-[#E3E6E2] p-8 md:p-12 space-y-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#12352C] text-[#F7F8F6]">
                    <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-2">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#12352C]">
                        Audit Brief Logged
                    </p>
                    <h2 className="font-display text-3xl md:text-4xl text-[#0E1116]">
                        Thank you. Your diagnostic review is queued.
                    </h2>
                    <p className="text-[15px] text-[#47505B] leading-relaxed">
                        {flash.success ||
                            'A senior consultant will review your brief and respond within one business day.'}
                    </p>
                </div>

                <div className="bg-[#F7F8F6] border border-[#E3E6E2] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <span className="block text-[12px] font-medium text-[#47505B]">
                            Executive Reference Code
                        </span>
                        <span className="font-mono text-xl font-bold tracking-[0.06em] text-[#12352C]">
                            {flash.reference_code}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => copyRef(flash.reference_code)}
                        className="ndc-press inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E3E6E2] bg-white hover:border-[#12352C] text-[12px] font-semibold text-[#0E1116] rounded-[2px] cursor-pointer"
                    >
                        {copied ? <Check className="w-3.5 h-3.5 text-[#12352C]" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? 'Copied' : 'Copy Code'}
                    </button>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row flex-wrap gap-3">
                    <a
                        href={`${whatsappLink}${whatsappLink.includes('?') ? '&' : '?'}text=${whatsappMsg}`}
                        target="_blank"
                        rel="noreferrer"
                        className="ndc-press inline-flex items-center justify-center gap-2 bg-[#12352C] text-[#F7F8F6] px-6 py-3 rounded-[2px] text-[14px] font-semibold hover:bg-[#0D2821]"
                    >
                        <MessageSquare className="w-4 h-4" />
                        Fast-track on WhatsApp
                    </a>
                    <button
                        type="button"
                        onClick={() => downloadFollowUpIcs(flash.reference_code, site.short_name || 'Nasir Digital Consultancy')}
                        className="ndc-press inline-flex items-center justify-center gap-2 border border-[#12352C] text-[#12352C] bg-white px-5 py-3 rounded-[2px] text-[14px] font-semibold hover:bg-[#EDF5F1] cursor-pointer"
                    >
                        <CalendarPlus className="w-4 h-4" />
                        Add Reminder (.ics)
                    </button>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="ndc-press inline-flex items-center justify-center border border-[#E3E6E2] text-[#0E1116] px-6 py-3 rounded-[2px] text-[14px] font-medium hover:bg-[#F7F8F6] cursor-pointer"
                    >
                        Submit another inquiry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E3E6E2] p-6 sm:p-8 md:p-10 space-y-8" noValidate>
            {/* Honeypot anti-spam field */}
            <div className="hidden" aria-hidden="true">
                <label htmlFor="company_fax">Fax Number</label>
                <input
                    id="company_fax"
                    name="company_fax"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={data.company_fax}
                    onChange={(e) => setData('company_fax', e.target.value)}
                />
            </div>

            {preselectedModel && (
                <div className="bg-[#F7F8F6] border-l-2 border-[#C6923A] px-4 py-3 text-[13px] text-[#0E1116]">
                    Pre-configured for <span className="font-semibold">{preselectedModel}</span> — adjust any field below.
                </div>
            )}

            {draftRestored && (
                <div className="bg-[#EDF5F1] border border-[#B7D4C6] px-4 py-2.5 flex items-center justify-between gap-3 text-[13px] text-[#12352C]">
                    <span>Your previous draft was restored automatically.</span>
                    <button
                        type="button"
                        onClick={clearDraft}
                        className="inline-flex items-center gap-1 font-semibold underline hover:text-[#0D2821] cursor-pointer shrink-0"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Clear draft
                    </button>
                </div>
            )}

            {/* Step Indicator + Progress Bar */}
            <div className="space-y-4 border-b border-[#E3E6E2] pb-6">
            <div className="w-full h-1 bg-[#ECEEEB] rounded-full overflow-hidden" aria-hidden="true">
                <div
                    className="h-full bg-[#C6923A] transition-[width] duration-300 ease-out"
                    style={{ width: `${Math.round((step / 3) * 100)}%` }}
                />
            </div>
            <div className="flex items-center gap-3">
                {[
                    { num: 1, label: 'Services' },
                    { num: 2, label: 'Your Goals' },
                    { num: 3, label: 'Contact Info' },
                ].map((item, idx) => {
                    const active = step === item.num;
                    const done = step > item.num;
                    return (
                        <React.Fragment key={item.num}>
                            <button
                                type="button"
                                onClick={() => {
                                    if (item.num < step) setStep(item.num);
                                }}
                                className={`flex items-center gap-2.5 text-[13px] font-semibold transition-colors ${
                                    active
                                        ? 'text-[#0E1116]'
                                        : done
                                          ? 'text-[#12352C] cursor-pointer'
                                          : 'text-[#A1AAB5]'
                                }`}
                            >
                                <span
                                    className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold border ${
                                        active
                                            ? 'bg-[#0E1116] text-white border-[#0E1116]'
                                            : done
                                              ? 'bg-[#12352C] text-white border-[#12352C]'
                                              : 'bg-white text-[#A1AAB5] border-[#E3E6E2]'
                                    }`}
                                >
                                    {done ? <Check className="w-3.5 h-3.5" /> : item.num}
                                </span>
                                <span className={active ? 'inline' : 'hidden sm:inline'}>{item.label}</span>
                            </button>
                            {idx < 2 && <span className="flex-1 h-[1px] bg-[#E3E6E2]" />}
                        </React.Fragment>
                    );
                })}
            </div>
            </div>

            {(stepError || errors.company_fax || errors._form_started_at || errors.cf_turnstile_response) && (
                <div role="alert" className="bg-[#FDF4F3] border border-[#E5B8B4] text-[#7A231E] px-4 py-3 text-[14px]">
                    {stepError || errors.cf_turnstile_response || errors._form_started_at || errors.company_fax}
                </div>
            )}

            {/* STEP 1: Scope & Stage */}
            {step === 1 && (
                <div className="ndc-panel-enter space-y-6">
                    <div>
                        <h3 className="font-display text-2xl text-[#0E1116] mb-1.5">
                            What do you need help with?
                        </h3>
                        <p className="text-[14px] text-[#47505B]">
                            Select one or more services. Not sure yet? Pick Strategic Business Consultancy and we&apos;ll guide you.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {DISCIPLINES.map((discipline) => {
                            const selected = data.selected_disciplines.includes(discipline);
                            return (
                                <button
                                    key={discipline}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => toggleDiscipline(discipline)}
                                    className={`ndc-press text-left px-4 py-3.5 border rounded-[2px] text-[14px] font-medium flex items-center justify-between gap-3 cursor-pointer ${
                                        selected
                                            ? 'bg-[#12352C] text-[#F7F8F6] border-[#12352C]'
                                            : 'bg-[#F7F8F6] text-[#0E1116] border-[#E3E6E2] hover:border-[#12352C]'
                                    }`}
                                >
                                    <span>{discipline}</span>
                                    <span
                                        className={`w-4 h-4 rounded-[2px] border inline-flex items-center justify-center shrink-0 ${
                                            selected
                                                ? 'border-[#C6923A] bg-[#C6923A] text-[#0E1116]'
                                                : 'border-[#A1AAB5]'
                                        }`}
                                    >
                                        {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    {errors.selected_disciplines && (
                        <p className="text-[13px] text-red-700">{errors.selected_disciplines}</p>
                    )}

                    <div className="space-y-2.5 pt-2">
                        <label htmlFor="business_stage" className="block text-[13px] font-semibold text-[#0E1116]">
                            Business Size / Stage
                        </label>
                        <select
                            id="business_stage"
                            value={data.business_stage}
                            onChange={(e) => setData('business_stage', e.target.value)}
                            className="w-full h-11 px-3.5 border border-[#E3E6E2] bg-white rounded-[2px] text-[14px] text-[#0E1116]"
                        >
                            {BUSINESS_STAGES.map((stage) => (
                                <option key={stage} value={stage}>
                                    {stage}
                                </option>
                            ))}
                        </select>
                        {errors.business_stage && (
                            <p className="text-[13px] text-red-700">{errors.business_stage}</p>
                        )}
                    </div>
                </div>
            )}

            {/* STEP 2: Context, Budget & Timeline */}
            {step === 2 && (
                <div className="ndc-panel-enter space-y-6">
                    <div>
                        <h3 className="font-display text-2xl text-[#0E1116] mb-1.5">
                            Tell us about your goals
                        </h3>
                        <p className="text-[14px] text-[#47505B]">
                            Share in a few plain sentences what you want to improve — more leads, a new website, better videos, or a stronger brand.
                        </p>
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="brief" className="block text-[13px] font-semibold text-[#0E1116]">
                            What would you like help with? <span className="text-red-600">*</span>
                        </label>
                        <textarea
                            id="brief"
                            rows={5}
                            value={data.brief}
                            onChange={(e) => setData('brief', e.target.value)}
                            placeholder="Example: We run a UK business with an outdated website and want more customer inquiries, better videos, and a fresh look..."
                            className="w-full p-3.5 border border-[#E3E6E2] bg-white rounded-[2px] text-[14px] text-[#0E1116] leading-relaxed"
                        />
                        <p
                            className={`text-[12px] ${
                                data.brief.trim().length < 20 ? 'text-[#7A5618]' : 'text-[#12352C]'
                            }`}
                        >
                            {data.brief.trim().length < 20
                                ? `${data.brief.trim().length} / 20 characters minimum`
                                : `${data.brief.trim().length} characters — looks good`}
                        </p>
                        {errors.brief && <p className="text-[13px] text-red-700">{errors.brief}</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label htmlFor="budget_tier" className="block text-[13px] font-semibold text-[#0E1116]">
                                Estimated Budget
                            </label>
                            <select
                                id="budget_tier"
                                value={data.budget_tier}
                                onChange={(e) => setData('budget_tier', e.target.value)}
                                className="w-full h-11 px-3.5 border border-[#E3E6E2] bg-white rounded-[2px] text-[14px] text-[#0E1116]"
                            >
                                {BUDGET_TIERS.map((tier) => (
                                    <option key={tier} value={tier}>
                                        {tier}
                                    </option>
                                ))}
                            </select>
                            {errors.budget_tier && (
                                <p className="text-[13px] text-red-700">{errors.budget_tier}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="timeline" className="block text-[13px] font-semibold text-[#0E1116]">
                                When would you like to start?
                            </label>
                            <select
                                id="timeline"
                                value={data.timeline}
                                onChange={(e) => setData('timeline', e.target.value)}
                                className="w-full h-11 px-3.5 border border-[#E3E6E2] bg-white rounded-[2px] text-[14px] text-[#0E1116]"
                            >
                                {TIMELINES.map((item) => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                            {errors.timeline && (
                                <p className="text-[13px] text-red-700">{errors.timeline}</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* STEP 3: Executive Contact Details */}
            {step === 3 && (
                <div className="ndc-panel-enter space-y-5">
                    <div>
                        <h3 className="font-display text-2xl text-[#0E1116] mb-1.5">
                            Where should we reply?
                        </h3>
                        <p className="text-[14px] text-[#47505B]">
                            Free &amp; confidential — we review your brief and reply within one business day.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label htmlFor="full_name" className="block text-[13px] font-semibold text-[#0E1116]">
                                Full Name <span className="text-red-600">*</span>
                            </label>
                            <input
                                id="full_name"
                                type="text"
                                required
                                value={data.full_name}
                                onChange={(e) => setData('full_name', e.target.value)}
                                className="w-full h-11 px-3.5 border border-[#E3E6E2] bg-white rounded-[2px] text-[14px]"
                            />
                            {errors.full_name && <p className="text-[13px] text-red-700">{errors.full_name}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="email" className="block text-[13px] font-semibold text-[#0E1116]">
                                Email Address <span className="text-red-600">*</span>
                            </label>
                            <input
                                id="email"
                                type="email"
                                required
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full h-11 px-3.5 border border-[#E3E6E2] bg-white rounded-[2px] text-[14px]"
                            />
                            {errors.email && <p className="text-[13px] text-red-700">{errors.email}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label htmlFor="company_name" className="block text-[13px] font-semibold text-[#0E1116]">
                                Business / Company Name <span className="text-red-600">*</span>
                            </label>
                            <input
                                id="company_name"
                                type="text"
                                required
                                value={data.company_name}
                                onChange={(e) => setData('company_name', e.target.value)}
                                className="w-full h-11 px-3.5 border border-[#E3E6E2] bg-white rounded-[2px] text-[14px]"
                            />
                            {errors.company_name && (
                                <p className="text-[13px] text-red-700">{errors.company_name}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="website_url" className="block text-[13px] font-semibold text-[#0E1116]">
                                Current Website (optional)
                            </label>
                            <input
                                id="website_url"
                                type="text"
                                placeholder="https://yourcompany.co.uk"
                                value={data.website_url}
                                onChange={(e) => setData('website_url', e.target.value)}
                                className="w-full h-11 px-3.5 border border-[#E3E6E2] bg-white rounded-[2px] text-[14px]"
                            />
                            {errors.website_url && <p className="text-[13px] text-red-700">{errors.website_url}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label htmlFor="whatsapp_phone" className="block text-[13px] font-semibold text-[#0E1116]">
                                WhatsApp / Direct Phone (optional)
                            </label>
                            <input
                                id="whatsapp_phone"
                                type="text"
                                placeholder="+44 ..."
                                value={data.whatsapp_phone}
                                onChange={(e) => setData('whatsapp_phone', e.target.value)}
                                className="w-full h-11 px-3.5 border border-[#E3E6E2] bg-white rounded-[2px] text-[14px]"
                            />
                            {errors.whatsapp_phone && (
                                <p className="text-[13px] text-red-700">{errors.whatsapp_phone}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="preferred_channel" className="block text-[13px] font-semibold text-[#0E1116]">
                                Preferred Follow-up Channel
                            </label>
                            <select
                                id="preferred_channel"
                                value={data.preferred_channel}
                                onChange={(e) => setData('preferred_channel', e.target.value)}
                                className="w-full h-11 px-3.5 border border-[#E3E6E2] bg-white rounded-[2px] text-[14px]"
                            >
                                <option value="email">Email Summary</option>
                                <option value="whatsapp">WhatsApp Consultation</option>
                                <option value="call">Scheduled Video / Phone Call</option>
                            </select>
                        </div>
                    </div>

                    {turnstileSiteKey && (
                        <div className="pt-2 space-y-2">
                            <div ref={turnstileContainerRef} />
                            {errors.cf_turnstile_response && (
                                <p className="text-[13px] text-red-700">{errors.cf_turnstile_response}</p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Navigation Buttons */}
            <div className="pt-4 border-t border-[#E3E6E2] flex items-center justify-between gap-4">
                {step > 1 ? (
                    <button
                        type="button"
                        onClick={() => {
                            setStepError('');
                            setStep(step - 1);
                        }}
                        className="ndc-press inline-flex items-center gap-2 text-[14px] font-medium text-[#47505B] hover:text-[#0E1116] px-2 py-2 cursor-pointer"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                    </button>
                ) : (
                    <span className="text-[12px] text-[#47505B]">Step {step} of 3 · ~90 seconds</span>
                )}

                {step < 3 ? (
                    <button
                        key="btn-next"
                        type="button"
                        onClick={nextStep}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-6 py-3 rounded-[2px] text-[14px] font-semibold hover:bg-[#0D2821] cursor-pointer"
                    >
                        Continue
                        <ArrowRight className="w-4 h-4" />
                    </button>
                ) : (
                    <button
                        key="btn-submit"
                        type="submit"
                        disabled={processing}
                        className="ndc-press inline-flex items-center gap-2 bg-[#12352C] text-[#F7F8F6] px-7 py-3 rounded-[2px] text-[14px] font-semibold hover:bg-[#0D2821] disabled:opacity-60 cursor-pointer"
                    >
                        {processing ? 'Submitting Request...' : 'Submit Free Audit Request'}
                        <ArrowRight className="w-4 h-4" />
                    </button>
                )}
            </div>
        </form>
    );
}
