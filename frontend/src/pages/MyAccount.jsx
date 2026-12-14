import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axiosInstance from '../axiosConfig';
import Alert from '../components/Alert';

const MAX_REASON_LENGTH = 255;

const formatDate = (date) =>
    new Date(date).toLocaleString('en-AU', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

const statusColours = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
};

const MyAccount = () => {
    const { user } = useAuth();
    const [request, setRequest] = useState(null);
    const [reason, setReason] = useState('');
    const [reasonError, setReasonError] = useState('');
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [submitError, setSubmitError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const fetchRequest = async () => {
            try {
                const response = await axiosInstance.get(
                    '/api/organiser-requests/mine',
                    { headers: { Authorization: `Bearer ${user.token}` } },
                );
                setRequest(response.data);
            } catch (error) {
                setErrorMessage('Could not load your organiser request.');
            }
            setLoading(false);
        };
        fetchRequest();
    }, [user.token]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitError('');
        setSuccessMessage('');

        if (!reason.trim()) {
            setReasonError('Please give a reason');
            return;
        }
        if (reason.trim().length > MAX_REASON_LENGTH) {
            setReasonError(`Must be ${MAX_REASON_LENGTH} characters or less`);
            return;
        }
        setReasonError('');
        setSubmitting(true);

        try {
            const response = await axiosInstance.post(
                '/api/organiser-requests',
                { reason },
                { headers: { Authorization: `Bearer ${user.token}` } },
            );
            setRequest(response.data);
            setReason('');
            setSuccessMessage('Request sent');
        } catch (error) {
            if (error.response?.data?.errors?.reason) {
                setReasonError(error.response.data.errors.reason);
            } else if (error.response?.status === 409) {
                // already pending (eg sent from another tab) - refresh the status card
                setSubmitError(error.response.data.message);
                try {
                    const latest = await axiosInstance.get(
                        '/api/organiser-requests/mine',
                        { headers: { Authorization: `Bearer ${user.token}` } },
                    );
                    setRequest(latest.data);
                } catch (err) {
                    // keep showing the 409 message
                }
            } else {
                setSubmitError(
                    error.response?.data?.message ||
                        'Could not send your request. Please try again.',
                );
            }
        }
        setSubmitting(false);
    };

    // form only shows if they've never made request or were rejected
    const canRequest = !request || request.status === 'rejected';

    return (
        <div className="max-w-xl mx-auto mt-6 px-4">
            {/* user info */}
            <div>
                <h1 className="text-2xl font-bold mb-4">My Account</h1>

                <div className="bg-white p-4 shadow-md rounded mb-4">
                    <p>
                        <span className="text-gray-600">Name:</span> {user.name}
                    </p>
                    <p>
                        <span className="text-gray-600">Email:</span>{' '}
                        {user.email}
                    </p>
                    <p>
                        <span className="text-gray-600">Role:</span> {user.role}
                    </p>
                </div>
            </div>

            {/* form / status */}
            <div>
                <div className="bg-white p-4 shadow-md rounded">
                    <h2 className="text-lg font-semibold mb-2">
                        Organiser access
                    </h2>

                    <Alert type="success" message={successMessage} />
                    <Alert type="error" message={errorMessage} />
                    <Alert type="error" message={submitError} />

                    {loading && <p className="text-gray-600">Loading...</p>}

                    {/* request sent - no form */}
                    {!loading && request && (
                        <div className="mb-4">
                            <div className="flex justify-between items-center">
                                <p className="text-sm text-gray-600">
                                    Sent {formatDate(request.createdAt)}
                                </p>
                                <span
                                    className={`text-xs px-2 py-1 rounded capitalize ${statusColours[request.status]}`}
                                >
                                    {request.status}
                                </span>
                            </div>
                            <p className="mt-2">{request.reason}</p>
                            {request.status === 'pending' && (
                                <p className="text-sm text-gray-600 mt-2">
                                    An admin will review your request.
                                </p>
                            )}
                            {request.status === 'approved' && (
                                <p className="text-sm text-gray-600 mt-2">
                                    Log out and back in to start creating
                                    events.
                                </p>
                            )}
                        </div>
                    )}

                    {/* new request - shows form */}
                    {!loading && !errorMessage && canRequest && (
                        <form onSubmit={handleSubmit} noValidate>
                            <label
                                htmlFor="reason"
                                className="block text-sm mb-1"
                            >
                                {request
                                    ? 'Send a new request'
                                    : 'Why do you want organiser access?'}
                            </label>
                            <textarea
                                id="reason"
                                rows="3"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-full p-2 border rounded"
                            />
                            <div className="flex justify-between text-sm mt-1">
                                <span className="text-red-600">
                                    {reasonError}
                                </span>
                                <span className="text-gray-500">
                                    {reason.trim().length}/{MAX_REASON_LENGTH}
                                </span>
                            </div>
                            <div className="flex justify-end mt-2">
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="bg-green-600 text-white px-4 py-2 rounded disabled:opacity-50"
                                >
                                    {submitting
                                        ? 'Sending...'
                                        : 'Request access'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MyAccount;
