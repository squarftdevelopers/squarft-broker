import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { fetchNotifications } from './notificationSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isJwtExpired } from '../../utils/tokenExpiry';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.31.27:3001';

const fetchWithTimeout = (url, options = {}, timeoutMs = 15000) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timeout));
};

const getKycStatus = (kyc) => String(
    kyc?.status || kyc?.kyc_status || kyc?.verification_status || kyc?.approval_status || ''
).toLowerCase();

const hasUploadedKycDocuments = (kyc) => Boolean(
    kyc?.aadhar_front_url
    || kyc?.aadhar_back_url
    || kyc?.pan_card_url
    || kyc?.profile_photo_url
    || (Array.isArray(kyc?.documents) && kyc.documents.length > 0)
);

const isKycSubmittedOrApproved = (kyc) => {
    if (!kyc) return false;

    const status = getKycStatus(kyc);
    if (['rejected', 'declined', 'failed'].includes(status)) return false;
    return ['approved', 'verified'].includes(status);
};

const isHttpUrl = (url) => typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'));

// Load token from storage on app start
export const loadToken = createAsyncThunk('auth/loadToken', async (_, { dispatch }) => {
    const [token, userJson] = await Promise.all([
        AsyncStorage.getItem('auth_token'),
        AsyncStorage.getItem('auth_user'),
    ]);
    let user = null;
    if (userJson) {
        try {
            user = JSON.parse(userJson);
            // Signed S3 URLs stored from a previous session are expired — strip them.
            // Fresh URLs are fetched after the token is restored.
            if (user) delete user.profilePictureUrl;
        } catch (e) {}
    }
    if (token && isJwtExpired(token)) {
        await Promise.all([
            AsyncStorage.removeItem('auth_token'),
            AsyncStorage.removeItem('auth_user'),
            AsyncStorage.removeItem('userData'),
        ]);
        return { token: null, user: null };
    }
    if (token) {
        dispatch(fetchUserProfile());
        dispatch(fetchNotifications());
    }
    return { token, user };
});

// Async Thunks
export const startLogin = createAsyncThunk(
    'auth/startLogin',
    async ({ phone }, { rejectWithValue }) => {
        try {
            const response = await fetchWithTimeout(`${API_BASE_URL}/auth/send-otp`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, purpose: 'login', role: 'broker' }),
            });
            const data = await response.json();
            if (response.status === 400 && data.message === 'No account found with this phone number') {
                return { needsRegistration: true };
            }
            if (!response.ok) {
                return rejectWithValue(data.message);
            }
            return data;
        } catch (err) { return rejectWithValue(err.name === 'AbortError' ? 'Request timed out. Please check your connection and try again.' : err.message); }
    }
);

export const loginUser = createAsyncThunk(
    'auth/loginUser',
    async (credentials, { rejectWithValue }) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ verified_token: credentials.verified_token, role: 'broker' }),
            });
            const data = await response.json();
            if (!response.ok) return rejectWithValue(data.message);
            return data;
        } catch (err) {
            return rejectWithValue(err.message);
        }
    }
);

export const registerUser = createAsyncThunk(
    'auth/registerUser',
    async (userData, { rejectWithValue }) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                    verified_token: userData.verified_token,
                    first_name: userData.first_name,
                    last_name: userData.last_name || '',
                    role: 'broker'
                }),
            });
            const data = await response.json();
            if (!response.ok) return rejectWithValue(data.message);
            return data;
        } catch (err) {
            return rejectWithValue(err.message);
        }
    }
);

export const sendOtpApi = createAsyncThunk(
    'auth/sendOtpApi',
    async ({ phone, purpose }, { rejectWithValue }) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/send-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, purpose, role: 'broker' }),
            });
            const data = await response.json();
            if (!response.ok) return rejectWithValue(data.message);
            return data; 
        } catch (err) {
            return rejectWithValue(err.message);
        }
    }
);

export const verifyOtpApi = createAsyncThunk(
    'auth/verifyOtpApi',
    async ({ otp_token, otp }, { rejectWithValue }) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otp_token, otp }),
            });
            const data = await response.json();
            if (!response.ok) return rejectWithValue(data.message);
            return data; // returns { verified, verified_token }
        } catch (err) {
            return rejectWithValue(err.message);
        }
    }
);

export const uploadKyc = createAsyncThunk(
    'auth/uploadKyc',
    async (payload = {}, { getState, rejectWithValue }) => {
        try {
            const { aadharFront, aadharBack, panCard, profilePhoto, aadharNumber, panNumber, existing } = payload;
            const token = getState().auth.token;
            const existingKyc = getState().auth.kyc;
            const method = (existing ?? Boolean(existingKyc)) ? 'PATCH' : 'POST';

            const formData = new FormData();
            const toFile = (asset, fallbackName) => {
                const extension = asset.uri.split('.').pop()?.split('?')[0] || 'jpg';
                return {
                    uri: asset.uri,
                    name: asset.fileName || asset.name || `${fallbackName}.${extension}`,
                    type: asset.mimeType || asset.type || 'image/jpeg',
                };
            };
            
            // Only append files if they exist and are not null
            if (profilePhoto && profilePhoto.uri) {
                formData.append('profile_photo', toFile(profilePhoto, 'profile_photo'));
            }
            if (aadharFront && aadharFront.uri) {
                formData.append('aadhar_front', toFile(aadharFront, 'aadhar_front'));
            }
            if (aadharBack && aadharBack.uri) {
                formData.append('aadhar_back', toFile(aadharBack, 'aadhar_back'));
            }
            if (panCard && panCard.uri) {
                formData.append('pan_card', toFile(panCard, 'pan_card'));
            }
            
         
            const aadharNum = (aadharNumber && typeof aadharNumber === 'string') ? aadharNumber.trim() : '';
            const panNum = (panNumber && typeof panNumber === 'string') ? panNumber.trim() : '';
            
            formData.append('aadhar_number', aadharNum);
            formData.append('pan_number', panNum);
            
            const response = await axios.request({
                url: `${API_BASE_URL}/api/v1/broker/kyc`,
                method,
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data',
                },
                data: formData,
                timeout: 60000,
            });
            return response.data;
        } catch (err) {
            const responseData = err.response?.data;
            const serverMessage = typeof responseData === 'string'
                ? responseData
                : responseData?.message || responseData?.error;
            return rejectWithValue(serverMessage || err.message || 'KYC upload failed');
        }
    }
);

export const fetchKyc = createAsyncThunk(
    'auth/fetchKyc',
    async (_, { getState, dispatch, rejectWithValue }) => {
        try {
            const token = getState().auth.token || await AsyncStorage.getItem('auth_token');
            if (!token) return rejectWithValue('No auth token found');
            const response = await fetch(`${API_BASE_URL}/api/v1/broker/kyc`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (response.status === 401) {
                dispatch(logout());
                return rejectWithValue('Unauthorized');
            }
            if (response.status === 404) return null;
            const data = await response.json();
            if (!response.ok) return rejectWithValue(data.message);
            return data.data;
        } catch (err) {
            return rejectWithValue(err.message);
        }
    }
);

// Fetch user profile
export const fetchUserProfile = createAsyncThunk(
    'auth/fetchProfile',
    async (_, { getState, dispatch, rejectWithValue }) => {
        try {
            const token = getState().auth.token || await AsyncStorage.getItem('auth_token');
            if (!token) return rejectWithValue('No auth token found');
            const response = await fetch(`${API_BASE_URL}/api/v1/profile/me`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (response.status === 401) {
                dispatch(logout());
                return rejectWithValue('Unauthorized');
            }
            const data = await response.json();
            if (!response.ok) return rejectWithValue(data.message);
            return data.data;
        } catch (err) {
            return rejectWithValue(err.message);
        }
    }
);

export const updateProfilePicture = createAsyncThunk(
    'auth/updateProfilePicture',
    async (asset, { getState, rejectWithValue }) => {
        try {
            const token = getState().auth.token;
            const formData = new FormData();
            formData.append('profilePicture', { uri: asset.uri, name: asset.fileName || 'profile.webp', type: asset.mimeType || 'image/jpeg' });
            const response = await fetch(`${API_BASE_URL}/api/v1/profile/me/profile-picture`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: formData });
            const data = await response.json();
            if (!response.ok) return rejectWithValue(data.message);
            return data.data;
        } catch (err) { return rejectWithValue(err.message); }
    }
);

// Change password
export const changePassword = createAsyncThunk(
    'auth/changePassword',
    async ({ currentPassword, newPassword }, { getState, rejectWithValue }) => {
        try {
            const token = getState().auth.token;
            const response = await fetch(`${API_BASE_URL}/api/v1/profile/change-password`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ currentPassword, newPassword }),
            });
            const data = await response.json();
            if (!response.ok) return rejectWithValue(data.message);
            return data.message;
        } catch (err) {
            return rejectWithValue(err.message);
        }
    }
);

// Delete account
export const deleteAccount = createAsyncThunk(
    'auth/deleteAccount',
    async (_, { getState, dispatch, rejectWithValue }) => {
        try {
            const token = getState().auth.token;
            const response = await fetch(`${API_BASE_URL}/api/v1/profile/me`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) return rejectWithValue(data.message || 'Failed to delete account');
            dispatch(logout());
            return data;
        } catch (err) {
            return rejectWithValue(err.message);
        }
    }
);

const authSlice = createSlice({
    name: 'auth',
    initialState: {
        name: '',
        mobile: '',
        password: '',
        newPassword: '',
        confirmPassword: '',
        profileImage: null,
        otp: ['', '', '', '', '', ''], // Changed to 6 digits as per backend swagger
        otpFlow: 'register',
        rememberMe: false,
        isLoggedIn: false,
        authChecked: false,
        isKycCompleted: false,
        token: null,
        user: null,
        loading: false,
        error: null,
        otpToken: null,
        verifiedToken: null,
        kyc: null,
        kycLoading: false,
        kycChecked: false,
        kycCheckFailed: false,
        kycAccessChecking: false,
        kycAccessChecked: false,
        kycRouteReady: false,
    },
    reducers: {
        setName: (state, action) => { state.name = action.payload; },
        setMobile: (state, action) => { state.mobile = action.payload; },
        setPassword: (state, action) => { state.password = action.payload; },
        setNewPassword: (state, action) => { state.newPassword = action.payload; },
        setConfirmPassword: (state, action) => { state.confirmPassword = action.payload; },
        setProfileImage: (state, action) => { state.profileImage = action.payload; },
        clearProfileImage: (state) => { state.profileImage = null; },
        setOtpDigit: (state, action) => {
            const { index, value } = action.payload;
            state.otp[index] = value;
        },
        clearOtp: (state) => { state.otp = ['', '', '', '', '', '']; },
        setOtpFlow: (state, action) => { state.otpFlow = action.payload; },
        toggleRememberMe: (state) => { state.rememberMe = !state.rememberMe; },
        setLoggedIn: (state, action) => { state.isLoggedIn = action.payload; },
        setKycCompleted: (state, action) => { state.isKycCompleted = action.payload; },
        setKycRouteReady: (state, action) => { state.kycRouteReady = action.payload; },
        clearError: (state) => { state.error = null; },
        logout: (state) => {
            state.mobile = '';
        state.password = '';
            state.profileImage = null;
            state.isLoggedIn = false;
            state.isKycCompleted = false;
            state.token = null;
            state.user = null;
            state.kyc = null;
            state.kycLoading = false;
            state.kycChecked = false;
            state.kycCheckFailed = false;
            state.kycAccessChecking = false;
            state.kycAccessChecked = false;
            state.kycRouteReady = false;
            state.authChecked = true;
            AsyncStorage.removeItem('auth_token');
            AsyncStorage.removeItem('auth_user');
        },
    },
    extraReducers: (builder) => {
        builder
            // Login
            .addCase(loginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.kyc = null;
                state.kycChecked = false;
                state.kycCheckFailed = false;
                state.kycAccessChecking = false;
                state.kycAccessChecked = false;
                state.kycRouteReady = false;
            })
            .addCase(startLogin.pending, (state) => { state.loading = true; state.error = null; })
            .addCase(startLogin.fulfilled, (state, action) => {
                state.loading = false;
                state.otpFlow = action.payload.needsRegistration ? 'register' : 'login';
                state.otpToken = action.payload.otp_token || null;
                if (action.payload.needsRegistration) {
                    state.name = '';
                }
            })
            .addCase(startLogin.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.loading = false;
                state.isLoggedIn = true;
                state.isKycCompleted = false;
                state.token = action.payload.token;
                state.user = action.payload.user;
                AsyncStorage.setItem('auth_token', action.payload.token);
                if (action.payload.user) {
                    // Never persist signed S3 URLs — they expire in 1 hour.
                    const { profilePictureUrl: _pic, ...userToStore } = action.payload.user;
                    AsyncStorage.setItem('auth_user', JSON.stringify(userToStore));
                }
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Register
            .addCase(registerUser.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.kycAccessChecking = false;
                state.kycAccessChecked = false;
                state.kycRouteReady = false;
            })
            .addCase(registerUser.fulfilled, (state, action) => {
                state.loading = false;
                state.isLoggedIn = true;
                state.isKycCompleted = false;
                state.kyc = null;
                state.kycChecked = false;
                state.kycCheckFailed = false;
                state.kycAccessChecking = false;
                state.kycAccessChecked = false;
                state.kycRouteReady = false;
                state.token = action.payload.token;
                state.user = action.payload.user;
                AsyncStorage.setItem('auth_token', action.payload.token);
                if (action.payload.user) {
                    const { profilePictureUrl: _pic, ...userToStore } = action.payload.user;
                    AsyncStorage.setItem('auth_user', JSON.stringify(userToStore));
                }
            })
            .addCase(registerUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Send OTP
            .addCase(sendOtpApi.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(sendOtpApi.fulfilled, (state, action) => {
                state.loading = false;
                state.error = null;
                state.otpToken = action.payload.otp_token;
            })
            .addCase(sendOtpApi.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || action.error?.message || 'Unable to send OTP. Please try again.';
            })
            // Verify OTP
            .addCase(verifyOtpApi.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(verifyOtpApi.fulfilled, (state, action) => {
                state.loading = false;
                state.error = null;
                state.verifiedToken = action.payload.verified_token;
            })
            .addCase(verifyOtpApi.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || action.error?.message || 'Invalid OTP. Please try again.';
            })
            // Load token
            .addCase(loadToken.fulfilled, (state, action) => {
                state.authChecked = true;
                const token = action.payload?.token || (typeof action.payload === 'string' ? action.payload : null);
                const user = action.payload?.user || null;
                if (token) {
                    state.token = token;
                    state.isLoggedIn = true;
                    if (user) {
                        state.user = user;
                    }
                    state.kycChecked = false;
                    state.kycCheckFailed = false;
                    state.kycAccessChecking = false;
                    state.kycAccessChecked = false;
                    state.kycRouteReady = false;
                }
            })
            .addCase(loadToken.rejected, (state) => {
                state.authChecked = true;
            })
            .addCase(uploadKyc.pending, (state) => { state.loading = true; state.error = null; })
            .addCase(uploadKyc.fulfilled, (state, action) => {
                const uploadedKyc = action.payload?.data || action.payload;
                state.loading = false;
                state.kyc = uploadedKyc || state.kyc;
                state.isKycCompleted = false;
                state.kycChecked = true;
            })
            .addCase(uploadKyc.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
            // Fetch KYC
            .addCase(fetchKyc.pending, (state, action) => {
                state.kycLoading = true;
                state.kycChecked = false;
                state.kycCheckFailed = false;
                state.error = null;
                if (action.meta.arg?.purpose === 'access') {
                    state.kycAccessChecking = true;
                }
            })
            .addCase(fetchKyc.fulfilled, (state, action) => {
                state.kycLoading = false;
                state.kycChecked = true;
                state.kycCheckFailed = false;
                state.kyc = action.payload;
                state.isKycCompleted = isKycSubmittedOrApproved(action.payload);
                if (action.meta.arg?.purpose === 'access') {
                    state.kycAccessChecking = false;
                    state.kycAccessChecked = true;
                }
                // Update in-memory signed URL only — never persist to AsyncStorage (expires in 1h).
                const signedPhoto = action.payload?.profile_photo_url;
                if (state.user && isHttpUrl(signedPhoto) && !isHttpUrl(state.user.profilePictureUrl)) {
                    state.user.profilePictureUrl = signedPhoto;
                    // Leave avatar_url as the raw S3 key so the backend can re-sign it next time.
                }
            })
            .addCase(fetchKyc.rejected, (state, action) => {
                state.kycLoading = false;
                state.kycChecked = true;
                state.kycCheckFailed = true;
                state.error = action.payload;
                if (action.meta.arg?.purpose === 'access') {
                    state.kycAccessChecking = false;
                    state.kycAccessChecked = true;
                }
            })
            // Fetch Profile
            .addCase(fetchUserProfile.pending, (state) => { state.loading = true; })
            .addCase(fetchUserProfile.fulfilled, (state, action) => {
                state.loading = false;
                const fetchedUser = action.payload?.user || action.payload;

                // Pick the best available signed URL for in-memory display (never stored).
                const freshSignedUrl = [
                    fetchedUser?.profilePictureUrl,
                    state.kyc?.profile_photo_url,
                ].find(isHttpUrl) || null;

                state.user = {
                    ...fetchedUser,
                    // In-memory signed URL — valid for this session only.
                    profilePictureUrl: freshSignedUrl,
                    // Keep the raw S3 key as avatar_url so future fetches can re-sign it.
                    avatar_url: fetchedUser?.avatar_url || state.user?.avatar_url || null,
                };
                if (state.user) {
                    // Persist only non-expiring data (strip the signed URL).
                    const { profilePictureUrl: _pic, ...userToStore } = state.user;
                    AsyncStorage.setItem('auth_user', JSON.stringify(userToStore));
                }
            })
            .addCase(fetchUserProfile.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(updateProfilePicture.pending, (state) => { state.loading = true; state.error = null; })
            .addCase(updateProfilePicture.fulfilled, (state, action) => {
                state.loading = false;
                const rawKey = action.payload?.avatar_url && !isHttpUrl(action.payload.avatar_url)
                    ? action.payload.avatar_url
                    : state.user?.avatar_url || null;
                const freshSigned = [action.payload?.profilePictureUrl, action.payload?.avatar_url].find(isHttpUrl) || null;
                if (state.user) {
                    // In-memory: show fresh signed URL immediately.
                    state.user.profilePictureUrl = freshSigned;
                    // Persist only the raw S3 key so next session can re-sign it.
                    state.user.avatar_url = rawKey;
                    const { profilePictureUrl: _pic, ...userToStore } = state.user;
                    AsyncStorage.setItem('auth_user', JSON.stringify(userToStore));
                }
            })
            .addCase(updateProfilePicture.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
            // Change Password
            .addCase(changePassword.pending, (state) => { state.loading = true; })
            .addCase(changePassword.fulfilled, (state) => { state.loading = false; })
            .addCase(changePassword.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });
    },
});

export const {
    setName, setMobile, setPassword, setNewPassword, 
    setConfirmPassword, setProfileImage, clearProfileImage, 
    setOtpDigit, clearOtp, setOtpFlow, toggleRememberMe, 
    setLoggedIn, setKycCompleted, setKycRouteReady, logout, clearError
} = authSlice.actions;

export default authSlice.reducer;
