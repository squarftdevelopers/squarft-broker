import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View,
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
  if (value === null || value === undefined || value === '') return null;
  return (
    <View style={{ minHeight: 34, paddingVertical: 6, flexDirection: 'row', alignItems: 'flex-start', borderBottomWidth: 1, borderBottomColor: '#F1F2F6' }}>
      <Text style={{ width: 108, color: '#8B92A0', fontSize: 10, lineHeight: 15, fontWeight: '700' }}>{label}</Text>
      <Text numberOfLines={multiline ? 2 : 1} style={{ flex: 1, color: '#172033', fontSize: 12, lineHeight: 16 }}>
        {String(value)}
      </Text>
    </View>
  );
}

function SiteVisitDetailsSheet({ visit, onClose }) {
  const insets = useSafeAreaInsets();
  if (!visit) return null;

  const visitDate = formatDate(visit.slot_start);
  const startTime = formatTime(visit.slot_start);
  const endTime = formatTime(visit.slot_end);
  const dateAndTime = [visitDate, startTime && endTime ? `${startTime} - ${endTime}` : startTime || endTime]
    .filter(Boolean)
    .join(' • ');
  const additionalProperties = (visit.additional_properties || [])
    .map((property) => property?.name)
    .filter(Boolean)
    .join(', ');
  const statusStyle = getStatusStyle(visit.status);
  const officerDetails = [visit.officer_name, visit.officer_phone].filter(Boolean).join(' • ');
  const visitInfo = [
    visit.purpose && readable(visit.purpose),
    visit.visitors_count && `${visit.visitors_count} visitor${Number(visit.visitors_count) === 1 ? '' : 's'}`,
    visit.otp_verified === 'true' ? 'OTP verified' : visit.otp_verified === 'false' ? 'OTP not verified' : null,
    visit.lead_temperature && `Lead: ${readable(visit.lead_temperature)}`,
  ].filter(Boolean).join(' • ');

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.48)', justifyContent: 'flex-end' }}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={{
            height: '88%',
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
                <Text numberOfLines={1} style={{ color: '#172033', fontSize: 14, fontWeight: '700' }}>
                  {visit.property_name || 'Property visit'}
                </Text>
                {!!visit.project_name && (
                  <Text numberOfLines={1} style={{ color: '#7B8290', fontSize: 11, marginTop: 2 }}>
                    {visit.project_name}
                  </Text>
                )}
              </View>
              <View style={{ backgroundColor: statusStyle.backgroundColor, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 }}>
                <Text style={{ color: statusStyle.color, fontSize: 10, fontWeight: '700' }}>{readable(visit.status)}</Text>
              </View>
            </View>

            <Detail label="DATE & TIME" value={dateAndTime} />
            <Detail label="ADDRESS" value={visit.property_address} multiline />
            <Detail label="PROPERTY TYPE" value={visit.property_type} />
            <Detail label="ASSIGNED OFFICER" value={officerDetails} />
            <Detail label="VISIT INFO" value={visitInfo} multiline />
            <Detail label="CUSTOMER NOTE" value={visit.user_note} multiline />
            <Detail label="OFFICER NOTE" value={visit.officer_note} multiline />
            <Detail label="CANCELLATION REASON" value={visit.cancellation_reason} multiline />
            <Detail label="OTHER PROPERTIES" value={additionalProperties} multiline />
            {visit.review?.rating != null && (
              <Detail
                label="CUSTOMER REVIEW"
                value={`${visit.review.rating}/5${visit.review.comment ? ` — ${visit.review.comment}` : ''}`}
                multiline
              />
            )}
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
          <Text numberOfLines={1} style={{ color: '#172033', fontSize: 14, fontWeight: '700' }}>
            {visit.property_name || 'Property visit'}
          </Text>
          {!!visit.project_name && (
            <Text numberOfLines={1} style={{ color: '#7B8290', fontSize: 11, marginTop: 2 }}>
              {visit.project_name}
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
      {!!visit.property_address && (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 7 }}>
          <Ionicons name="navigate-outline" size={15} color="#697386" style={{ marginTop: 1 }} />
          <Text numberOfLines={2} style={{ flex: 1, color: '#697386', fontSize: 12, marginLeft: 6, lineHeight: 17 }}>
            {visit.property_address}
          </Text>
        </View>
      )}
      {!!visit.officer_name && (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 7 }}>
          <Ionicons name="person-outline" size={15} color="#697386" />
          <Text numberOfLines={1} style={{ flex: 1, color: '#697386', fontSize: 12, marginLeft: 6 }}>
            {`Officer: ${visit.officer_name}`}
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
