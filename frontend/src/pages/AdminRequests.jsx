import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axiosInstance from '../axiosConfig';
import Alert from '../components/Alert';

const formatDate = (date) =>
    new Date(date).toLocaleString('en-AU', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

const AdminRequests = () => {
    const { user } = useAuth();
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [decidingId, setDecidingId] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [reasons, setReasons] = useState({});

    useEffect(() => {
        const fetchRequests = async () => {
            try {
                const response = await axiosInstance.get(
                    '/api/organiser-requests?status=pending',
                    { headers: { Authorization: `Bearer ${user.token}` } },
                );
                setRequests(response.data);
            } catch (error) {
                setErrorMessage('Could not load organiser requests.');
            }
            setLoading(false);
        };
        fetchRequests();
    }, [user.token]);

    const handleDecision = async (request, decision) => {
        setErrorMessage('');
        setSuccessMessage('');
        setDecidingId(request._id);

        try {
            await axiosInstance.patch(
                `/api/organiser-requests/${request._id}`,
                decision === 'rejected'
                    ? { decision, decisionReason: reasons[request._id] || '' }
                    : { decision },
                { headers: { Authorization: `Bearer ${user.token}` } },
            );
            setRequests(requests.filter((r) => r._id !== request._id));
            setSuccessMessage(
                decision === 'approved'
                    ? `Approved ${request.user.name}. They'll have organiser access next time they log in.`
                    : `Rejected ${request.user.name}'s request.`,
            );
        } catch (error) {
            // 409 means another admin already decided it, so take it off the list
            if (error.response?.status === 409) {
                setRequests(requests.filter((r) => r._id !== request._id));
            }
            setErrorMessage(
                error.response?.data?.message ||
                    'Could not save the decision. Please try again.',
            );
        }
        setDecidingId(null);
    };

    return (
        <div className="max-w-4xl mx-auto mt-10 px-4">
            <h1 className="text-2xl font-bold mb-4">Organiser requests</h1>

            <Alert type="success" message={successMessage} />
            <Alert type="error" message={errorMessage} />

            {loading && <p className="text-gray-600">Loading...</p>}

            {/* empty state */}
            {!loading && requests.length === 0 && (
                <p className="text-gray-600">No requests to review.</p>
            )}

            {requests.map((request) => (
                <div
                    key={request._id}
                    className="bg-white p-4 shadow-md rounded mb-4"
                >
                    <div className="flex justify-between items-center">
                        <div>
                            <p className="font-semibold">{request.user.name}</p>
                            <p className="text-sm text-gray-600">
                                {request.user.email}
                            </p>
                        </div>
                        <p className="text-sm text-gray-600">
                            Sent {formatDate(request.createdAt)}
                        </p>
                    </div>
                    <p className="mt-2">{request.reason}</p>
                    <textarea
                        value={reasons[request._id] || ''}
                        onChange={(e) =>
                            setReasons({
                                ...reasons,
                                [request._id]: e.target.value,
                            })
                        }
                        maxLength={255}
                        placeholder="Reason for rejecting (optional)"
                        disabled={decidingId === request._id}
                        rows={2}
                        className="w-full mt-2 p-2 border rounded"
                    ></textarea>
                    <div className="flex justify-end mt-2">
                        <button
                            onClick={() => handleDecision(request, 'rejected')}
                            disabled={decidingId === request._id}
                            className="bg-red-500 text-white px-4 py-2 rounded mr-2 hover:bg-red-700 disabled:opacity-50"
                        >
                            Reject
                        </button>
                        <button
                            onClick={() => handleDecision(request, 'approved')}
                            disabled={decidingId === request._id}
                            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-800 disabled:opacity-50"
                        >
                            Approve
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default AdminRequests;
