import moment from "moment";

export const formatReels = (records) => {
    try {
        return records.map((record) => ({
            ...record,
            addedTime: moment(record.createdAt).format("MMMM D, YYYY, h:mm A")
            // createdAt: undefined, // Remove the original date field
        }));
    } catch (error) {
        throw new Error("Failed to format reels");
    }
};
