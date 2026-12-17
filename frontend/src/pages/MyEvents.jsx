import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosInstance from '../axiosConfig';
import Alert from '../components/Alert';

const formatDate = (date) =>
    new Date(date).toLocaleString('en-AU', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

// open events past end + 240h count as closed
const displayStatus = (event) => {
    if (event.status === 'open' && new Date() >= new Date(event.closesAt)) {
        return 'closed';
    }
    return event.status;
};

const MyEvents = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState(
        location.state?.message || '',
    );

    // commented out code from Janelles IFQ636A2-36 - FR- T5 Editing or Cancelling a Series
    // const [seriesModalEvent, setSeriesModalEvent] = useState(null);
    // const [occurrenceDate, setOccurrenceDate] = useState('');
    // const [newStartDate, setNewStartDate] = useState('');
    // const [newEndDate, setNewEndDate] = useState('');
    // const [scope, setScope] = useState('single');

    // const openSeriesModal = (event) => {
    //     setSeriesModalEvent(event);
    //     const initialDate = (
    //         event.occurrenceDate ||
    //         event.startDate ||
    //         event.date ||
    //         ''
    //     )
    //         .toString()
    //         .slice(0, 10);
    //     setOccurrenceDate(initialDate);
    //     setNewStartDate(initialDate);
    //     setNewEndDate(
    //         (event.recurrence?.endDate || '').toString().slice(0, 10),
    //     );
    //     setScope('upcoming');
    // };

    // const getAuthToken = () => {
    //     const directToken = localStorage.getItem('token');
    //     if (directToken) return directToken;

    //     const rawUser = localStorage.getItem('user');
    //     if (rawUser) {
    //         try {
    //             const parsedUser = JSON.parse(rawUser);
    //             return parsedUser?.token || parsedUser?.accessToken || '';
    //         } catch {
    //             return '';
    //         }
    //     }
    //     return '';
    // };

    // const handleSeriesAction = async (action) => {
    //     setErrorMessage('');

    //     if (!seriesModalEvent || !occurrenceDate) {
    //         setErrorMessage('Missing event or target session date.');
    //         return;
    //     }

    //     const token = getAuthToken();
    //     if (!token) {
    //         setErrorMessage(
    //             'You are not logged in (no token found). Please log out and log back in.',
    //         );
    //         return;
    //     }

    //     const isSeriesScope = scope === 'upcoming' || scope === 'all';

    //     const updates =
    //         action === 'edit'
    //             ? isSeriesScope
    //                 ? {
    //                       recurrence: {
    //                           ...(newStartDate
    //                               ? { startDate: newStartDate }
    //                               : {}),
    //                           ...(newEndDate ? { endDate: newEndDate } : {}),
    //                       },
    //                   }
    //                 : { date: newStartDate }
    //             : {};

    //     try {
    //         const res = await fetch(
    //             `/api/events/${seriesModalEvent._id}/recurring-session`,
    //             {
    //                 method: 'PATCH',
    //                 headers: {
    //                     'Content-Type': 'application/json',
    //                     Authorization: `Bearer ${token}`,
    //                 },
    //                 body: JSON.stringify({
    //                     action,
    //                     occurrenceDate,
    //                     scope,
    //                     updates,
    //                 }),
    //             },
    //         );

    //         const data = await res.json();

    //         if (!res.ok) {
    //             throw new Error(data.message || 'Failed to update series');
    //         }

    //         const rawEvent = data.event || data;
    //         if (action === 'cancel' && scope === 'upcoming') {
    //             setEvents((prev) =>
    //                 prev.filter((ev) => ev._id !== rawEvent._id),
    //             );
    //             setSeriesModalEvent(null);
    //             return;
    //         }

    //         const isSeriesScope = scope === 'upcoming' || scope === 'all';
    //         const updatedEvent = {
    //             ...rawEvent,
    //             ...(action === 'edit' && isSeriesScope && newStartDate
    //                 ? {
    //                       startDate:
    //                           rawEvent.recurrence?.startDate || newStartDate,
    //                   }
    //                 : {}),
    //             ...(action === 'edit' && isSeriesScope && newEndDate
    //                 ? { endDate: rawEvent.recurrence?.endDate || newEndDate }
    //                 : {}),
    //             ...(action === 'edit' && scope === 'single' && newStartDate
    //                 ? {
    //                       startDate:
    //                           rawEvent.date ||
    //                           rawEvent.startDate ||
    //                           newStartDate,
    //                   }
    //                 : {}),
    //         };

    //         setEvents((prev) =>
    //             prev.map((ev) =>
    //                 ev._id === updatedEvent._id ? updatedEvent : ev,
    //             ),
    //         );
    //         setSeriesModalEvent(null);
    //     } catch (err) {
    //         console.error(err.message);
    //         setErrorMessage(err.message || 'Failed to update series');
    //     }
    // };
    const [tagFilterInput, setTagFilterInput] = useState('');
    const [activeTags, setActiveTags] = useState([]);
    const handleAddFilterTag = () => {
        const normalised = tagFilterInput.trim().toLowerCase();
        if (normalised && !activeTags.includes(normalised)) {
            setActiveTags((prev) => [...prev, normalised]);
        }
        setTagFilterInput('');
    };

    const handleRemoveFilterTag = (tagToRemove) => {
        setActiveTags((prev) => prev.filter((tag) => tag !== tagToRemove));
    };
    // remove the message from history so it doesn't come back on refresh
    useEffect(() => {
        if (location.state?.message) {
            navigate(location.pathname, { replace: true });
        }
    }, [location, navigate]);

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const response = await axiosInstance.get('/api/events/mine', {
                    headers: { Authorization: `Bearer ${user.token}` },
                });
                setEvents(response.data);
            } catch (error) {
                setErrorMessage('Could not load your events.');
            }
            setLoading(false);
        };
        fetchEvents();
    }, [user.token]);

    const handleStatusChange = async (event, newStatus) => {
        if (
            newStatus === 'closed' &&
            !window.confirm(
                "Close feedback early? Attendees won't be able to submit, edit or delete feedback, and it can't be reopened.",
            )
        ) {
            return;
        }
        setErrorMessage('');
        setSuccessMessage('');
        try {
            const response = await axiosInstance.patch(
                `/api/events/${event._id}/status`,
                { status: newStatus },
                { headers: { Authorization: `Bearer ${user.token}` } },
            );
            setEvents(
                events.map((e) => (e._id === event._id ? response.data : e)),
            );
            setSuccessMessage(
                newStatus === 'open'
                    ? 'Feedback is now open.'
                    : 'Feedback has been closed.',
            );
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || 'Could not update the event.',
            );
        }
    };
    const normalisedActiveTags = activeTags
        .map((t) => String(t).trim().toLowerCase())
        .filter(Boolean);
    const filteredEvents =
        normalisedActiveTags.length === 0
            ? events
            : events.filter((event) => {
                  const eventTags = (event.tags || []).map((t) =>
                      String(t).trim().toLowerCase(),
                  );
                  return normalisedActiveTags.every((tag) =>
                      eventTags.includes(tag),
                  );
              });

    return (
        <>
            <div className="max-w-4xl mx-auto mt-10 px-4">
                <div className="flex justify-between items-center mb-4">
                    <h1 className="text-2xl font-bold">My Events</h1>
                    {events.length > 0 && (
                        <Link
                            to="/events/new"
                            className="bg-green-600 text-white px-4 py-2 rounded"
                        >
                            Create event
                        </Link>
                    )}
                </div>

                <Alert type="success" message={successMessage} />
                <Alert type="error" message={errorMessage} />

                {loading && <p className="text-gray-600">Loading...</p>}

                {!loading && !errorMessage && events.length === 0 && (
                    <div className="bg-white p-6 shadow-md rounded text-center">
                        <p className="text-gray-600 mb-4">
                            You haven't created any events yet.
                        </p>
                        <Link
                            to="/events/new"
                            className="bg-green-600 text-white px-4 py-2 rounded"
                        >
                            Create event
                        </Link>
                    </div>
                )}
                <div className="bg-white p-4 shadow-md rounded mb-4">
                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Filter by tag"
                            value={tagFilterInput}
                            onChange={(e) => setTagFilterInput(e.target.value)}
                            className="flex-1 p-2 border rounded"
                        />
                        <button
                            type="button"
                            onClick={handleAddFilterTag}
                            className="bg-blue-600 text-white px-4 py-2 rounded"
                        >
                            Add tag
                        </button>
                        {activeTags.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setActiveTags([])}
                                className="bg-gray-200 px-3 py-2 rounded"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                    {activeTags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                            {activeTags.map((tag) => (
                                <button
                                    key={tag}
                                    type="button"
                                    onClick={() => handleRemoveFilterTag(tag)}
                                    className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded"
                                >
                                    {tag} x
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {filteredEvents
                    .filter((ev) => {
                        const seriesEnd = ev.recurrence?.endDate
                            ? new Date(ev.recurrence.endDate)
                            : null;
                        const seriesStart =
                            ev.recurrence?.startDate || ev.startDate;
                        if (
                            seriesEnd &&
                            seriesStart &&
                            seriesEnd < new Date(seriesStart)
                        ) {
                            return false;
                        }
                        return true;
                    })
                    .map((event) => (
                        <div
                            key={event._id}
                            className="bg-white p-4 shadow-md rounded mb-3"
                        >
                            <div className="flex justify-between items-center">
                                <h2 className="text-lg font-semibold">
                                    {event.title}
                                </h2>
                                <span className="text-sm bg-gray-200 px-2 py-1 rounded capitalize">
                                    {displayStatus(event)}
                                </span>
                            </div>
                            <p className="text-sm text-gray-600">
                                {formatDate(event.startDate)} –{' '}
                                {formatDate(event.endDate)}
                            </p>
                            {event.location && (
                                <p className="text-sm text-gray-600">
                                    {event.location}
                                </p>
                            )}
                            {displayStatus(event) === 'open' && (
                                <p className="text-sm text-gray-600">
                                    Closes {formatDate(event.closesAt)}
                                </p>
                            )}
                            {Array.isArray(event.tags) &&
                                event.tags.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                        <span className="text-xs font-medium text-gray-500">
                                            Tags:
                                        </span>
                                        {event.tags.map((tag) => (
                                            <span
                                                key={tag}
                                                className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            <div className="mt-3 flex flex-wrap gap-2">
                                {/* drafts can't have feedback, so no results link */}
                                {event.status !== 'draft' && (
                                    <Link
                                        to={`/events/${event._id}/results`}
                                        className="inline-block bg-gray-700 text-white px-3 py-1 rounded mr-2"
                                    >
                                        View results
                                    </Link>
                                )}
                                {event.status === 'draft' &&
                                    new Date() < new Date(event.closesAt) && (
                                        <button
                                            onClick={() =>
                                                handleStatusChange(
                                                    event,
                                                    'open',
                                                )
                                            }
                                            className="bg-blue-600 text-white px-3 py-1 rounded"
                                        >
                                            Open feedback
                                        </button>
                                    )}
                                {displayStatus(event) === 'open' && (
                                    <button
                                        onClick={() =>
                                            handleStatusChange(event, 'closed')
                                        }
                                        className="bg-red-600 text-white px-3 py-1 rounded"
                                    >
                                        Close feedback early
                                    </button>
                                )}
                                {/* commented out code from Janelles IFQ636A2-36 - FR- T5 Editing or Cancelling a Series   */}
                                {/*{displayStatus(event)!=='open'&&(
                            <button
                                type='button'
                                onClick={()=>openSeriesModal(event)}
                                className='bg-blue-600 text-white px-3 py-1 rounded'
                            >
                                Edit/Cancel Series
                            </button>
                        )}*/}
                            </div>
                        </div>
                    ))}
            </div>
            {/* commented out code from Janelles IFQ636A2-36 - FR- T5 Editing or Cancelling a Series */}
            {/*{seriesModalEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg space-y-4">
                <h2 className="text-lg font-semibold">
                    Manage Series: {seriesModalEvent.title}
                </h2>
                <div>
                    <label className="block text-sm font-medium mb-1">Apply to</label>
                    <select
                        value={scope}
                        onChange={(e) => setScope(e.target.value)}
                        className="w-full border rounded px-3 py-2"
                    >
                        <option value="upcoming">All upcoming sessions</option>
                        <option value="single">This session only</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Original Session Date</label>
                    <input
                        type="date"
                        value={occurrenceDate}
                        readOnly
                        className="w-full border rounded px-3 py-2"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">New Date</label>
                    <input
                        type="date"
                        value={newStartDate}
                        onChange={(e) => setNewStartDate(e.target.value)}
                        className="w-full border rounded px-3 py-2"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">New Series End Date</label>
                    <input
                        type="date"
                        value={newEndDate}
                        onChange={(e) => setNewEndDate(e.target.value)}
                        className="w-full border rounded px-3 py-2"
                    />
                </div>
                <div className="flex items-center justify-between pt-2">
                    <button
                        type="button"
                        onClick={() => handleSeriesAction('cancel')}
                        className="bg-red-600 text-white px-3 py-2 rounded"
                    >
                        Cancel Series
                    </button>
                    <div className="space-x-2">
                        <button
                            type="button"
                            onClick={() => setSeriesModalEvent(null)}
                            className="border px-3 py-2 rounded"
                        >
                            Close
                        </button>
                        <button
                            type="button"
                            onClick={() => handleSeriesAction('edit')}
                            className="bg-blue-600 text-white px-3 py-2 rounded"
                        >
                            Save Date
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )}*/}
        </>
    );
};

export default MyEvents;
