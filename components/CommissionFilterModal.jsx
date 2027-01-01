import { useLayout } from "../utils/useLayout";
import { useEffect, useState } from 'react';
import { ScrollView, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const statuses = [
  { id: 'all', label: 'All Status' },
  { id: 'paid', label: 'Paid' },
  { id: 'pending', label: 'Pending' },
];

const periods = [
  { id: 'all', label: 'All Time' },
  { id: 'month', label: 'This Month' },
  { id: '3months', label: 'Last 3 Months' },
  { id: '6months', label: 'Last 6 Months' },
];

function Option({ options, selected, onSelect }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.id}
          onPress={() => onSelect(option.id)}
          style={{
            minHeight: 44,
            paddingHorizontal: 13,
            borderRadius: 8,
            borderWidth: 1.5,
            borderColor: selected === option.id ? '#4A43EC' : '#E5E7EB',
            backgroundColor: selected === option.id ? '#F4F3FF' : '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: selected === option.id ? '#4A43EC' : '#6B7280', fontSize: 12, fontWeight: '600' }}>{option.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function CommissionFilterModal({ visible, onClose, onApplyFilters, initialStatus = 'all', initialDateFilter = 'all' }) {
    const { insets, availableHeight } = useLayout();
  const [status, setStatus] = useState(initialStatus);
  const [period, setPeriod] = useState(initialDateFilter);

  useEffect(() => {
    if (visible) {
      setStatus(initialStatus);
      setPeriod(initialDateFilter);
    }
  }, [visible, initialStatus, initialDateFilter]);

  const apply = () => {
    onApplyFilters({ status, dateFilter: period });
    onClose();
  };

  const reset = () => {
    setStatus('all');
    setPeriod('all');
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.48)', justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Dismiss" onPress={onClose} style={{ flex: 1 }} />
        <View style={{ width: '100%', height: Math.min(availableHeight, availableHeight * 0.70 + insets.bottom), backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' }}>
          <View style={{ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#EEF0F4' }}>
            <Text style={{ flexShrink: 1, fontSize: 18, fontWeight: '700', color: '#111827' }}>Filter Commissions</Text>
            <Pressable accessibilityLabel="Close filters" onPress={onClose} hitSlop={12} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={20} color="#111827" />
            </Pressable>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16, paddingHorizontal: 16, paddingTop: 14 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#1F2937', marginBottom: 8 }}>Status</Text>
            <Option options={statuses} selected={status} onSelect={setStatus} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#1F2937', marginTop: 18, marginBottom: 8 }}>Time Period</Text>
            <Option options={periods} selected={period} onSelect={setPeriod} />
          </ScrollView>
          <View style={{ minHeight: 68, paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(10, insets.bottom), flexDirection: 'row', gap: 10, borderTopWidth: 1, borderColor: '#E5E7EB' }}>
            <TouchableOpacity onPress={reset} style={{ flex: 1, minHeight: 48, borderRadius: 10, borderWidth: 1.5, borderColor: '#4A43EC', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#4A43EC', fontWeight: '700' }}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={apply} style={{ flex: 1, minHeight: 48, borderRadius: 10, backgroundColor: '#4A43EC', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
