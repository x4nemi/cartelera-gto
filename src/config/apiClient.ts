export const AIApi = {
    /**
     * Extract event dates from an Instagram post caption and/or images using Azure OpenAI.
     * Returns either specific dates, a recurring weekday pattern, or nothing.
     */
    async extractDates({ text, imageUrls }: { text?: string; imageUrls?: string[] }): Promise<
        | { type: "specific"; dates: string[] }
        | { type: "recurring"; daysOfWeek: number[]; label: string }
        | { type: "none" }
    > {
        // Hard 25s ceiling so a stalled OpenAI image fetch (IG CDN URLs can be slow/expired)
        // can never lock the UI in a spinner state.
        const response = await fetch(`/api/extractDates`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, imageUrls }),
            signal: AbortSignal.timeout(25000),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error || "Failed to extract dates");
        }

        return response.json();
    },

    /**
     * Extract structured event details (title, tags, location, price, type)
     * from an Instagram post caption and/or images using Azure OpenAI.
     * Returns null on transport error so callers can degrade gracefully.
     */
    async extractEventDetails({
        text,
        imageUrls,
    }: {
        text?: string;
        imageUrls?: string[];
    }): Promise<{
        title: string | null;
        tags: string[];
        location: string | null;
        price: string | null;
        eventType: "event" | "workshop" | "calendar" | null;
        isEvent: boolean;
        isEventConfidence: number;
        isEventReason: string | null;
        confidence: {
            title: number;
            tags: number;
            location: number;
            price: number;
            eventType: number;
        };
    } | null> {
        try {
            // Hard 25s ceiling so a stalled OpenAI image fetch (IG CDN URLs can be slow/expired)
            // can never lock the UI in a spinner state.
            const response = await fetch(`/api/extractEventDetails`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, imageUrls }),
                signal: AbortSignal.timeout(25000),
            });
            if (!response.ok) return null;
            return await response.json();
        } catch {
            return null;
        }
    },
};

export const ApifyAPI = {
    /**
     * Run an Apify actor synchronously and return the dataset items.
     * The server waits for the run to finish and fetches dataset items in one call.
     */
    async runActorSync(actorId: string, input: object): Promise<{ data: any; items: any[] }> {
        const response = await fetch(`/api/runApifyActor`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ actorId, input }),
        });

        if (!response.ok) {
            throw new Error(`Failed to run actor: ${response.statusText}`);
        }

        return response.json();
    },
};

// Azure Storage API for uploading images
export const AzureStorageAPI = {
    /**
     * Upload an image from a URL to Azure Blob Storage via Azure Function
     * @param imageUrl - The source image URL (e.g., Instagram CDN URL)
     * @param filename - The desired filename for the blob
     * @returns The new Azure Blob Storage URL
     */
    async uploadImageFromUrl(
        imageUrl: string,
        filename: string,
        opts?: { maxSize?: number; stableName?: boolean }
    ): Promise<string> {
        const response = await fetch(`/api/uploadImage`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ imageUrl, filename, ...opts }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to upload image");
        }

        const result = await response.json();
        return result.url;
    },

    /**
     * Upload multiple images and return their new URLs
     * @param images - Array of { url, filename } objects
     * @returns Array of new Azure Blob Storage URLs
     */
    async uploadMultipleImages(images: { url: string; filename: string }[]): Promise<string[]> {
        const uploads = images.map(img => 
            this.uploadImageFromUrl(img.url, img.filename)
        );
        return Promise.all(uploads);
    },

    /**
     * Upload a file directly to Azure Blob Storage via SAS token
     * @param file - The File object to upload
     * @param filename - The desired filename for the blob
     * @returns The public Azure Blob Storage URL
     */
    async uploadFile(file: File, filename: string): Promise<string> {
        // 1. Get a short-lived SAS upload URL from our Function
        const tokenResponse = await fetch(`/api/getSasToken`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ filename, contentType: file.type }),
        });

        if (!tokenResponse.ok) {
            const error = await tokenResponse.json();
            throw new Error(error.error || "Failed to get upload URL");
        }

        const { sasUrl, blobUrl } = await tokenResponse.json();

        // 2. Upload directly to Blob Storage
        const uploadResponse = await fetch(sasUrl, {
            method: "PUT",
            headers: {
                "x-ms-blob-type": "BlockBlob",
                "Content-Type": file.type || "image/jpeg",
            },
            body: file,
        });

        if (!uploadResponse.ok) {
            throw new Error("Failed to upload file to storage");
        }

        return blobUrl;
    },

    /**
     * Upload multiple files directly in parallel via SAS tokens
     * @param files - Array of File objects
     * @returns Array of Azure Blob Storage URLs
     */
    async uploadMultipleFiles(files: File[]): Promise<string[]> {
        const uploads = files.map((file, i) => {
            const ext = file.name.split(".").pop() || "jpg";
            const filename = `manual_${i}.${ext}`;
            return this.uploadFile(file, filename);
        });
        return Promise.all(uploads);
    }
};

// Re-export domain types from src/types so backend + frontend share one source.
export type {
    PostData,
    UserData,
    OwnerRef,
    PostStatus,
    PostType,
    PostSource,
    UserStatus,
    AISuggestions,
    PaginatedResponse,
} from "@/types";

import type { PostData, UserData, PostStatus, PaginatedResponse } from "@/types";

// Cosmos DB API for user and event management
export const CosmosAPI = {
    /**
     * Insert or update a user in the database
     */
    async insertUser(userData: UserData): Promise<{ success: boolean; username: string; posts?: { created: number; updated: number } }> {
        if (userData.profilePicUrl) {
            try {
                const filenameHD = `${userData.username}_profile.jpg`;
                const newImageUrlHD = await AzureStorageAPI.uploadImageFromUrl(userData.profilePicUrl, filenameHD, {
                    maxSize: 160,
                    stableName: true,
                });
                userData.profilePicUrl = newImageUrlHD;
            } catch (err) {
                // If upload fails, log the error but continue with the original URL
                console.warn("Failed to upload profile picture to Azure, using original URL:", err);
            }
        }

        const response = await fetch(`/api/insertUser`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(userData),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to insert user");
        }

        return response.json();
    },

    /**
     * Get a user by username
     */
    async getUser(username: string): Promise<UserData | null> {
        const response = await fetch(`/api/getUser?username=${encodeURIComponent(username)}`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (response.status === 404) {
            return null;
        }

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to get user");
        }

        return response.json();
    },

    /**
    /**
     * Get all users. By default the backend returns only approved users; pass
     * `status` to filter by another lifecycle state, or `"all"` for everyone.
     */
    async getUsers(options: { status?: "draft" | "pending" | "approved" | "rejected" | "all"; limit?: number } = {}): Promise<UserData[]> {
        const params = new URLSearchParams();
        if (options.status) params.append("status", options.status);
        // The API defaults to 20 per page; request the max so all organizers load.
        params.append("limit", String(options.limit ?? 100));
        const qs = params.toString();
        const response = await fetch(`/api/getUsers${qs ? `?${qs}` : ""}`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to get users");
        }

        const result = await response.json();
        return result.users;
    },

    /**
     * Patch admin-managed user fields (auto-detect toggle + scan frequency).
     */
    async updateUser(
        username: string,
        patch: { autoDetectEnabled?: boolean; scanIntervalDays?: number; resultsLimit?: number }
    ): Promise<{ success: boolean; username: string }> {
        const response = await fetch(`/api/updateUser`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, ...patch }),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error || "Failed to update user");
        }

        return response.json();
    },

    /**
     * Insert or update an event/post (upsert)
     */
    async insertEvent(eventData: PostData): Promise<{ success: boolean; shortCode: string; isNew?: boolean }> {
        const response = await fetch(`/api/insertEvent`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(eventData),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to insert event");
        }

        return response.json();
    },

    /**
     * Get a single event by shortCode
     */
    async getEvent(shortCode: string): Promise<PostData | null> {
        const response = await fetch(`/api/getEvent?shortCode=${encodeURIComponent(shortCode)}`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (response.status === 404) {
            return null;
        }

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to get event");
        }

        return response.json();
    },

    /**
     * Get paginated events/posts
     */
    async getEvents(options: {
        page?: number;
        limit?: number;
        ownerUsername?: string;
        status?: PostStatus;
        upcoming?: boolean;
        /** "YYYY-MM": return every matching event in that calendar month instead of paging by offset. */
        month?: string;
    } = {}): Promise<PaginatedResponse<PostData>> {
        const params = new URLSearchParams();
        if (options.page) params.append("page", options.page.toString());
        if (options.limit) params.append("limit", options.limit.toString());
        if (options.ownerUsername) params.append("ownerUsername", options.ownerUsername);
        if (options.status) params.append("status", options.status);
        if (options.upcoming) params.append("upcoming", "true");
        if (options.month) params.append("month", options.month);

        const response = await fetch(`/api/getEvents?${params.toString()}`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to get events");
        }

        return response.json();
    },

    /**
     * Update an event (publish, dismiss, or update dates).
     * Note: state lives in the `status` field; "publish" sets status:"published", "dismiss" sets status:"dismissed".
     */
    async updateEvent(shortCode: string, action: "publish" | "dismiss" | "updateDates", data?: { dates?: string[]; type?: string; reviewedBy?: string }): Promise<{ success: boolean }> {
        const response = await fetch(`/api/updateEvent`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ shortCode, action, ...data }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to update event");
        }

        return response.json();
    },

    /**
     * Delete an event by shortCode
     */
    async deleteEvent(shortCode: string): Promise<{ success: boolean; shortCode: string }> {
        const response = await fetch(`/api/deleteEvent?shortCode=${encodeURIComponent(shortCode)}`, {
            method: "DELETE",
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error || "Failed to delete event");
        }

        return response.json();
    },

    /**
     * Get pending (auto-detected) events for a user
     */
    async getPendingEvents(ownerUsername: string): Promise<PostData[]> {
        const params = new URLSearchParams({ ownerUsername, status: "pending" });
        const response = await fetch(`/api/getEvents?${params.toString()}`);

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Failed to get pending events");
        }

        const result = await response.json();
        return result.data || [];
    },
};

/**
 * Create a user from Instagram username
 * First checks if user exists in database, if not fetches from Apify and inserts
 */
export const createUser = async (username: string): Promise<UserData | null> => {
    // First check if user already exists
    const existingUser = await CosmosAPI.getUser(username);
    if (existingUser) {
        if(existingUser.private) {
            throw new Error("La cuenta de Instagram es privada. Por favor, asegúrate de que tu cuenta sea pública para continuar.");
        }
        return existingUser;
    }

    // If not found, run Apify actor to get user data
    const input = {
        "usernames": [username],
        "resultsLimit": 1
    };

    const apifyResult = await ApifyAPI.runActorSync("dSCLg0C3YEZ83HzYX", input);
    const datasetItems = apifyResult.items;

    if (!datasetItems || datasetItems.length === 0) {
        return null;
    }

    const userData = datasetItems[0];

    // Validate that we got actual profile data (Apify may return error stubs for non-existent users)
    if (!userData || !userData.username || userData.error) {
        return null;
    }
    
    // Map Apify response to our UserData structure (no posts)
    const nowIso = new Date().toISOString();
    const userToInsert: UserData = {
        username: userData.username,
        fullName: userData.fullName,
        url: userData.url,
        biography: userData.biography,
        externalUrls: userData.externalUrls || [],
        profilePicUrl: userData.profilePicUrlHD || userData.profilePicUrl,
        private: !!userData.isPrivate,
        autoDetectEnabled: false,
        status: "draft",
        createdAt: nowIso,
        updatedAt: nowIso,
    };

    const result = await CosmosAPI.insertUser(userToInsert);

    if (userData.isPrivate) {
        throw new Error("La cuenta de Instagram es privada. Por favor, asegúrate de que tu cuenta sea pública para continuar.");
    }

    if (!result.success) {
        throw new Error("Error inserting user into database");
    }

    // Return the user data we inserted
    return userToInsert;
};

export const updateUser = async (userData: UserData, status: PostStatus | "approved" | "rejected" | "pending" = "pending"): Promise<UserData> => {
    // When the user finishes the signup form we move them from "draft" → "pending" review.
    // Admin actions later promote to "approved" or "rejected".
    userData.status = status as UserData["status"];
    userData.updatedAt = new Date().toISOString();
    const result = await CosmosAPI.insertUser(userData);

    if (!result.success) {
        throw new Error("Error updating user in database");
    }

    return userData;
}

export const createPost = async (IgLink: string): Promise<PostData> => {
    // Extract shortcode from Instagram link
    const match = IgLink.match(/instagram\.com\/p\/([a-zA-Z0-9_-]+)/);
    if (!match || match.length < 2) {
        throw new Error("Invalid Instagram link");
    }
    const shortCode = match[1];

    // Check if post already exists in database
    const existingPost = await CosmosAPI.getEvent(shortCode);
    if (existingPost) {
        return existingPost;
    }

    // Run Apify instagram-scraper with directUrls
    const cleanUrl = `https://www.instagram.com/p/${shortCode}/`;
    const input = {
        "directUrls": [cleanUrl],
        "resultsLimit": 1
    };

    const apifyResult = await ApifyAPI.runActorSync("shu8hvrXbJbY3Eb9W", input);
    const datasetItems = apifyResult.items;
    
    if (datasetItems.length === 0) {
        throw new Error("No post data found from Apify actor");
    }

    const postData = datasetItems[0]

    // store images in Azure Blob Storage
    let imageUrls: string[] = [];
    
    // Collect all image URLs - displayUrl first, then any additional images
    let allImageUrls: string[] = [];
    if (postData.images && postData.images.length > 0) {
        allImageUrls.push(...postData.images);
    }
    
    // Upload all images to Azure Blob Storage
    if (allImageUrls.length > 0) {
        const uploadPromises = allImageUrls.map((imgUrl: string, index: number) => {
            const filename = `${shortCode}_image_${index + 1}.jpg`;
            return AzureStorageAPI.uploadImageFromUrl(imgUrl, filename);
        });
        imageUrls = await Promise.all(uploadPromises);
    } else {
        // If no images array, at least try to upload the displayUrl
        if (postData.displayUrl) {
            const filename = `${shortCode}_image_1.jpg`;
            const uploadedUrl = await AzureStorageAPI.uploadImageFromUrl(postData.displayUrl, filename);
            imageUrls.push(uploadedUrl);
        }
    }

    // Map Apify response to our PostData structure
    const nowIso = new Date().toISOString();
    const postToInsert: PostData = {
        shortCode: postData.shortCode,
        caption: postData.caption,
        url: postData.url,
        images: imageUrls,
        ownerUsername: postData.ownerUsername,
        timestamp: postData.timestamp,
        dates: null,
        type: "event",
        status: "draft",
        source: "instagram",
        taggedUsers: [
            ...new Set<string>([
                ...(postData.taggedUsers ?? []).map((u: { username: string }) => u.username),
                ...(postData.coauthorProducers ?? []).map((u: { username: string }) => u.username),
            ])
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
    };

    const insertResult = await CosmosAPI.insertEvent(postToInsert);

    if (!insertResult.success) {
        throw new Error("Error inserting post into database");
    }

    // Return the post data we inserted
    return postToInsert;
}

export const updatePost = async (postData: PostData): Promise<PostData> => {
    const result = await CosmosAPI.insertEvent(postData);

    if (!result.success) {
        throw new Error("Error updating post in database");
    }

    return postData;
}