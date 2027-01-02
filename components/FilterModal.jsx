import PropertyTypeGrid from "./property/PropertyTypeGrid";
import { useLayout } from "../utils/useLayout";
import { useEffect, useState } from 'react';
import { ScrollView, Image, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BudgetRangePicker, { DEFAULT_BUDGET_RANGE, normalizeBudgetRange } from './BudgetRangePicker';

const mainTypes = [
  { id: 'residential', label: 'Residential', image: require('../assets/icons/property-types/House2.png') },
  { id: 'commercial', label: 'Commercial', image: require('../assets/icons/property-types/commercial.png') },
];

const statuses = [
  { id: 'approved', label: 'Approved' },
  { id: 'pending', label: 'Pending Review' },
  { id: 'rejected', label: 'Rejected' },
];

export default function FilterModal({ visible, onClose, onApplyFilters, initialFilters = null }) {
    const { insets, availableHeight } = useLayout();
  const [category, setCategory] = useState(initialFilters?.category || null);
  const [status, setStatus] = useState(initialFilters?.status || null);
  const [budget, setBudget] = useState(() => normalizeBudgetRange(initialFilters?.budgetRange));

  useEffect(() => {
    if (visible) {
      setCategory(initialFilters?.category || null);
      setStatus(initialFilters?.status || null);
      setBudget(normalizeBudgetRange(initialFilters?.budgetRange));
    }
  }, [visible, initialFilters]);

  const apply = () => {
    onApplyFilters({ category, propertyTypes: [], bhks: [], status, budgetRange: budget });
    onClose();
  };

  const reset = () => {
    setCategory(null);
    setStatus(null);
    setBudget(DEFAULT_BUDGET_RANGE);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.48)', justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Dismiss" onPress={onClose} style={{ flex: 1 }} />
        <View
          style={{ width: '100%', height: Math.min(availableHeight, availableHeight * 0.88 + insets.bottom), backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' }}
        >
          <View style={{ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#EEF0F4' }}>
            <Text style={{ flexShrink: 1, fontSize: 18, fontWeight: '700', color: '#111827' }}>Filter</Text>
            <Pressable accessibilityLabel="Close filters" onPress={onClose} hitSlop={12} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={20} color="#111827" />
            </Pressable>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16, paddingHorizontal: 16, paddingTop: 10 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#1F2937', marginBottom: 8 }}>Category</Text>
            <PropertyTypeGrid items={mainTypes} variant="category">
              {(item, tileWidth) => (
                <TouchableOpacity key={item.id} onPress={() => setCategory(category === item.id ? null : item.id)} style={{ width: tileWidth, minHeight: 82, borderRadius: 12, borderWidth: 1.5, borderColor: category === item.id ? '#4A43EC' : '#E5E7EB', backgroundColor: category === item.id ? '#F4F3FF' : '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                  <Image source={item.image} style={{ width: 46, height: 38 }} resizeMode="contain" />
                  <Text style={{ marginTop: 3, fontSize: 12, fontWeight: '600', color: category === item.id ? '#4A43EC' : '#374151' }}>{item.label}</Text>
                </TouchableOpacity>
              )}
            </PropertyTypeGrid>

            <Text style={{ fontSize: 14, fontWeight: '700', color: '#1F2937', marginTop: 14, marginBottom: 8 }}>Property Status</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <TouchableOpacity onPress={() => setStatus(null)} style={{ borderRadius: 8, borderWidth: 1.5, borderColor: !status ? '#4A43EC' : '#E5E7EB', backgroundColor: !status ? '#F4F3FF' : '#FFFFFF', paddingHorizontal: 16, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: !status ? '#4A43EC' : '#6B7280', fontWeight: '600', fontSize: 12 }}>All</Text>
              </TouchableOpacity>
              {statuses.map((item) => (
                <TouchableOpacity key={item.id} onPress={() => setStatus(item.id)} style={{ borderRadius: 8, borderWidth: 1.5, borderColor: status === item.id ? '#4A43EC' : '#E5E7EB', backgroundColor: status === item.id ? '#F4F3FF' : '#FFFFFF', minHeight: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: status === item.id ? '#4A43EC' : '#6B7280', fontWeight: '600', fontSize: 12 }}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ marginTop: 8 }}>
              <BudgetRangePicker values={budget} onChange={setBudget} />
            </View>
          </ScrollView>

          <View style={{ minHeight: 68, paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(10, insets.bottom), flexDirection: 'row', gap: 10, borderTopWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' }}>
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
