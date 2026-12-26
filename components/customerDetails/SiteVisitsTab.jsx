import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { visitService } from '../../services/visitService';

const formatDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const formatTime = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
};

const readable = (value) => String(value || '').replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const cleanText = (value) => {
  if (value === null || value === undefined) return null;
  const cleaned = String(value)
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && !/^tbd$/i.test(part))
    .join(', ');
  return cleaned || null;
};

const getStatusStyle = (status) => {
  switch (String(status || '').toLowerCase()) {
    case 'completed':
      return { backgroundColor: '#ECFDF3', color: '#15803D' };
    case 'cancelled':
    case 'rescheduled':
      return { backgroundColor: '#FEF2F2', color: '#DC2626' };
    case 'confirmed':
      return { backgroundColor: '#EEF2FF', color: '#4A43EC' };
    default:
      return { backgroundColor: '#FFF7ED', color: '#C2410C' };
  }
};

function Detail({ label, value, multiline = false }) {
  const displayValue = cleanText(value);
  if (!displayValue) return null;
  return (
    <View style={{ minHeight: 34, paddingVertical: 6, flexDirection: 'row', alignItems: 'flex-start', borderBottomWidth: 1, borderBottomColor: '#F1F2F6' }}>
      <Text style={{ width: '35%', paddingRight: 6, color: '#8B92A0', fontSize: 10, lineHeight: 15, fontWeight: '700' }}>{label}</Text>
      <Text numberOfLines={multiline ? 3 : 2} style={{ flex: 1, minWidth: 0, flexShrink: 1, color: '#172033', fontSize: 12, lineHeight: 16 }}>
        {displayValue}
      </Text>
    </View>
  );
}

function SiteVisitDetailsSheet({ visit, onClose }) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  if (!visit) return null;

  const visitDate = formatDate(visit.slot_start);
  const startTime = formatTime(visit.slot_start);
  const endTime = formatTime(visit.slot_end);
  const dateAndTime = [visitDate, startTime && endTime ? `${startTime} - ${endTime}` : startTime || endTime]
    .filter(Boolean)
    .join(' • ');
  const additionalProperties = (visit.additional_properties || [])
    .map((property) => cleanText(property?.name))
    .filter(Boolean)
    .join(', ');
  const statusStyle = getStatusStyle(visit.status);
  const officerDetails = [cleanText(visit.officer_name), cleanText(visit.officer_phone)].filter(Boolean).join(' • ');
  const visitInfo = [
    cleanText(visit.purpose) && readable(cleanText(visit.purpose)),
    visit.visitors_count && `${visit.visitors_count} visitor${Number(visit.visitors_count) === 1 ? '' : 's'}`,
    visit.otp_verified === 'true' ? 'OTP verified' : visit.otp_verified === 'false' ? 'OTP not verified' : null,
    cleanText(visit.lead_temperature) && `Lead: ${readable(cleanText(visit.lead_temperature))}`,
  ].filter(Boolean).join(' • ');
  const review = visit.review?.rating != null
    ? `${visit.review.rating}/5${cleanText(visit.review.comment) ? ` — ${cleanText(visit.review.comment)}` : ''}`
    : null;
  const details = [
    { label: 'DATE & TIME', value: dateAndTime },
    { label: 'ADDRESS', value: cleanText(visit.property_address), multiline: true },
    { label: 'PROPERTY TYPE', value: cleanText(visit.property_type) },
    { label: 'ASSIGNED OFFICER', value: officerDetails, multiline: true },
    { label: 'VISIT INFO', value: visitInfo, multiline: true },
    { label: 'CUSTOMER NOTE', value: cleanText(visit.user_note), multiline: true },
    { label: 'OFFICER NOTE', value: cleanText(visit.officer_note), multiline: true },
    { label: 'CANCELLATION REASON', value: cleanText(visit.cancellation_reason), multiline: true },
    { label: 'OTHER PROPERTIES', value: additionalProperties, multiline: true },
    { label: 'CUSTOMER REVIEW', value: review, multiline: true },
  ].filter((detail) => cleanText(detail.value));
  const detailsHeight = details.reduce((height, detail) => height + (detail.multiline ? 60 : 36), 0);
  const sheetHeight = Math.min(
    windowHeight * 0.86,
    124 + detailsHeight + Math.max(insets.bottom, 12)
  );

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.48)', justifyContent: 'flex-end' }}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={{
            height: sheetHeight,
            width: '100%',
            backgroundColor: '#FFFFFF',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            overflow: 'hidden',
            paddingBottom: Math.max(insets.bottom, 12),
          }}
        >
          <View style={{ height: 56, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#EEF0F4' }}>
            <Text numberOfLines={1} style={{ flex: 1, marginRight: 12, fontSize: 17, fontWeight: '700', color: '#111827' }}>
              Site Visit Details
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close site visit details"
              style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="close" size={20} color="#111827" />
            </Pressable>
          </View>

          <View style={{ flex: 1, paddingHorizontal: 18, paddingTop: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#F1F0FF', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                <Ionicons name="location" size={20} color="#4A43EC" />
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={{ color: '#172033', fontSize: 14, fontWeight: '700' }}>
                  {cleanText(visit.property_name) || 'Property visit'}
                </Text>
                {!!cleanText(visit.project_name) && (
                  <Text numberOfLines={2} style={{ color: '#7B8290', fontSize: 11, marginTop: 2 }}>
                    {cleanText(visit.project_name)}
                  </Text>
                )}
              </View>
              <View style={{ backgroundColor: statusStyle.backgroundColor, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 }}>
                <Text style={{ color: statusStyle.color, fontSize: 10, fontWeight: '700' }}>{readable(visit.status)}</Text>
              </View>
            </View>

            {details.map((detail) => <Detail key={detail.label} {...detail} />)}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function VisitCard({ visit, onPress }) {
  const statusStyle = getStatusStyle(visit.status);
  const visitDate = formatDate(visit.slot_start);
  const visitTime = formatTime(visit.slot_start);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View site visit for ${visit.property_name || 'property'}`}
      onPress={onPress}
      style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECEEF4', borderRadius: 16, padding: 14, marginBottom: 11 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#F1F0FF', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
          <Ionicons name="location" size={20} color="#4A43EC" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#172033', fontSize: 14, fontWeight: '700' }}>
            {cleanText(visit.property_name) || 'Property visit'}
          </Text>
          {!!cleanText(visit.project_name) && (
            <Text style={{ color: '#7B8290', fontSize: 11, marginTop: 2 }}>
              {cleanText(visit.project_name)}
            </Text>
          )}
        </View>
        <View style={{ backgroundColor: statusStyle.backgroundColor, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5, marginLeft: 8 }}>
          <Text style={{ color: statusStyle.color, fontSize: 10, fontWeight: '700' }}>{readable(visit.status)}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
        <Ionicons name="calendar-outline" size={15} color="#697386" />
        <Text style={{ color: '#4B5563', fontSize: 12, marginLeft: 6 }}>
          {[visitDate, visitTime].filter(Boolean).join(' • ') || 'Schedule not available'}
        </Text>
      </View>
      {!!cleanText(visit.property_address) && (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 7 }}>
          <Ionicons name="navigate-outline" size={15} color="#697386" style={{ marginTop: 1 }} />
          <Text numberOfLines={2} style={{ flex: 1, color: '#697386', fontSize: 12, marginLeft: 6, lineHeight: 17 }}>
            {cleanText(visit.property_address)}
          </Text>
        </View>
      )}
      {!!cleanText(visit.officer_name) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 7 }}>
          <Ionicons name="person-outline" size={15} color="#697386" />
          <Text numberOfLines={2} style={{ flex: 1, color: '#697386', fontSize: 12, marginLeft: 6 }}>
            {`Officer: ${cleanText(visit.officer_name)}`}
          </Text>
        </View>
      )}
      <View style={{ alignItems: 'flex-end', marginTop: 7 }}>
        <Text style={{ color: '#4A43EC', fontSize: 11, fontWeight: '700' }}>View details  ›</Text>
      </View>
    </Pressable>
  );
}

export default function SiteVisitsTab({ requirementId, refreshVersion = 0 }) {
  const [visits, setVisits] = useState([]);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    visitService.listCustomerVisits(requirementId, { signal: controller.signal })
      .then((response) => {
        if (active) {
          setVisits(Array.isArray(response.data) ? response.data : []);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load site visits.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [requirementId, refreshVersion, retry]);

  const retryLoading = () => {
    setLoading(true);
    setError('');
    setRetry((value) => value + 1);
  };

  return (
    <View style={{ paddingBottom: 12 }}>
      <Text style={{ color: '#111827', fontSize: 15, fontWeight: '700', marginBottom: 12 }}>
        Site Visits
      </Text>
      {loading ? (
        <View style={{ paddingVertical: 36, alignItems: 'center' }} accessibilityLabel="Loading site visits">
          <ActivityIndicator color="#4A43EC" />
          <Text style={{ color: '#8B92A0', fontSize: 12, marginTop: 9 }}>Loading site visits...</Text>
        </View>
      ) : error ? (
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#ECEEF4' }}>
          <Text style={{ color: '#B42318', fontSize: 13 }}>{error}</Text>
          <TouchableOpacity onPress={retryLoading} style={{ marginTop: 12 }}>
            <Text style={{ color: '#4A43EC', fontWeight: '700', fontSize: 13 }}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : visits.length ? (
        visits.map((visit) => (
          <VisitCard key={visit.visit_id} visit={visit} onPress={() => setSelectedVisit(visit)} />
        ))
      ) : (
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 18, borderWidth: 1, borderColor: '#ECEEF4', alignItems: 'center' }}>
          <Ionicons name="calendar-clear-outline" size={28} color="#A3A8B5" />
          <Text style={{ color: '#374151', fontSize: 14, fontWeight: '700', marginTop: 9 }}>No site visits yet</Text>
          <Text style={{ color: '#8B92A0', fontSize: 12, textAlign: 'center', marginTop: 4 }}>
            Site visits scheduled for this customer will appear here.
          </Text>
        </View>
      )}
      <SiteVisitDetailsSheet visit={selectedVisit} onClose={() => setSelectedVisit(null)} />
    </View>
  );
}
