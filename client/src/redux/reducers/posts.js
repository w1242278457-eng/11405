import * as types from "../constants/postConstants";
import { LOGOUT } from "../constants/authConstants";

const sortPostsByDate = (postIds, postMap) => {
  return [...postIds].sort((a, b) => {
    const postA = postMap[a];
    const postB = postMap[b];
    if (!postA || !postB) return 0;
    return new Date(postB.createdAt) - new Date(postA.createdAt);
  });
};

const mergePosts = (existingIds, existingMap, newPosts) => {
  if (!newPosts || newPosts.length === 0) {
    return { ids: existingIds, map: existingMap };
  }

  const updatedMap = { ...existingMap };
  const newIds = [];

  newPosts.forEach((post) => {
    if (!post || !post._id) return;
    const isNew = !updatedMap[post._id];
    updatedMap[post._id] = post;
    if (isNew) {
      newIds.push(post._id);
    }
  });

  const allIds = [...existingIds, ...newIds];
  const sortedIds = sortPostsByDate(allIds, updatedMap);

  return {
    ids: sortedIds,
    map: updatedMap,
  };
};

const addPostToCollections = (existingIds, existingMap, newPost) => {
  if (!newPost || !newPost._id) {
    return { ids: existingIds, map: existingMap };
  }

  const updatedMap = {
    ...existingMap,
    [newPost._id]: newPost,
  };

  const updatedIds = [newPost._id, ...existingIds.filter((id) => id !== newPost._id)];
  const sortedIds = sortPostsByDate(updatedIds, updatedMap);

  return {
    ids: sortedIds,
    map: updatedMap,
  };
};

const updateSinglePost = (postMap, updatedPost) => {
  if (!updatedPost || !updatedPost._id || !postMap[updatedPost._id]) {
    return postMap;
  }
  return {
    ...postMap,
    [updatedPost._id]: {
      ...postMap[updatedPost._id],
      ...updatedPost,
    },
  };
};

const deleteSinglePost = (ids, map, postId) => {
  const newIds = ids.filter((id) => id !== postId);
  const newMap = { ...map };
  delete newMap[postId];
  return { ids: newIds, map: newMap };
};

const convertPostsToMap = (posts) => {
  if (!posts || posts.length === 0) {
    return { ids: [], map: {} };
  }

  const map = {};
  const ids = [];

  posts.forEach((post) => {
    if (post && post._id) {
      map[post._id] = post;
      ids.push(post._id);
    }
  });

  const sortedIds = sortPostsByDate(ids, map);

  return { ids: sortedIds, map };
};

const initialState = {
  post: null,
  posts: {
    ids: [],
    map: {},
  },
  publicPosts: {
    ids: [],
    map: {},
  },
  ownPost: null,
  savedPosts: {
    ids: [],
    map: {},
  },
  totalPosts: 0,
  communityPosts: {
    ids: [],
    map: {},
  },
  followingUsersPosts: {
    ids: [],
    map: {},
  },
  totalCommunityPosts: 0,
  postError: null,
  postCategory: null,
  confirmationToken: null,
  isPostInappropriate: false,
  isCommentInappropriate: false,
};

const postsReducer = (state = initialState, action) => {
  const { type, payload } = action;

  switch (type) {
    case LOGOUT:
      return {
        ...state,
        post: null,
        posts: { ids: [], map: {} },
        publicPosts: { ids: [], map: {} },
        ownPost: null,
        savedPosts: { ids: [], map: {} },
        totalPosts: 0,
        communityPosts: { ids: [], map: {} },
        followingUsersPosts: { ids: [], map: {} },
        totalCommunityPosts: 0,
        postError: null,
        commentError: null,
        postCategory: null,
        confirmationToken: null,
        isPostInappropriate: false,
        isCommentInappropriate: false,
      };

    case types.CREATE_POST_SUCCESS:
    case types.CONFIRM_POST_SUCCESS: {
      const updatedPosts = addPostToCollections(
        state.posts.ids,
        state.posts.map,
        payload
      );
      const updatedCommunityPosts = addPostToCollections(
        state.communityPosts.ids,
        state.communityPosts.map,
        payload
      );

      return {
        ...state,
        posts: updatedPosts,
        communityPosts: updatedCommunityPosts,
        totalPosts: state.totalPosts + 1,
        totalCommunityPosts: state.totalCommunityPosts + 1,
        postError: null,
        postCategory: null,
        confirmationToken: null,
        isPostInappropriate: false,
      };
    }

    case types.CREATE_POST_FAIL:
    case types.CONFIRM_POST_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.CREATE_POST_FAIL_INAPPROPRIATE:
      return {
        ...state,
        isPostInappropriate: true,
      };

    case types.CREATE_POST_FAIL_DETECT_CATEGORY:
      return {
        ...state,
        confirmationToken: payload,
      };

    case types.CREATE_POST_FAIL_CATEGORY_MISMATCH:
      return {
        ...state,
        postCategory: payload,
      };

    case types.CLEAR_CREATE_POST_FAIL:
      return {
        ...state,
        postError: null,
        postCategory: null,
        confirmationToken: null,
        isPostInappropriate: false,
      };

    case types.GET_POST_SUCCESS:
      return {
        ...state,
        post: payload,
        postError: null,
      };
    case types.GET_POST_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.GET_OWN_POST_SUCCESS:
      return {
        ...state,
        ownPost: payload,
        postError: null,
      };
    case types.GET_OWN_POST_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.CLEAR_POST:
      return {
        ...state,
        post: null,
        comments: [],
      };

    case types.CLEAR_POSTS:
      return {
        ...state,
        posts: { ids: [], map: {} },
        totalPosts: 0,
      };

    case types.CLEAR_COMMUNITY_POSTS:
      return {
        ...state,
        communityPosts: { ids: [], map: {} },
        totalCommunityPosts: 0,
      };

    case types.GET_POSTS_SUCCESS: {
      const newPosts = payload?.posts || [];
      const totalPosts = payload?.totalPosts || 0;

      if (payload.page === 1) {
        const converted = convertPostsToMap(newPosts);
        return {
          ...state,
          posts: converted,
          totalPosts,
          postError: null,
        };
      } else {
        const merged = mergePosts(state.posts.ids, state.posts.map, newPosts);
        return {
          ...state,
          posts: merged,
          totalPosts,
          postError: null,
        };
      }
    }

    case types.GET_POSTS_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.GET_COMMUNITY_POSTS_SUCCESS: {
      const newPosts = payload?.posts || [];
      const totalCommunityPosts = payload?.totalCommunityPosts || 0;

      if (payload.page === 1) {
        const converted = convertPostsToMap(newPosts);
        return {
          ...state,
          communityPosts: converted,
          totalCommunityPosts,
          postError: null,
        };
      } else {
        const merged = mergePosts(
          state.communityPosts.ids,
          state.communityPosts.map,
          newPosts
        );
        return {
          ...state,
          communityPosts: merged,
          totalCommunityPosts,
          postError: null,
        };
      }
    }

    case types.GET_COMMUNITY_POSTS_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.GET_FOLLOWING_USERS_POSTS_SUCCESS: {
      const converted = convertPostsToMap(payload || []);
      return {
        ...state,
        followingUsersPosts: converted,
        postError: null,
      };
    }

    case types.GET_FOLLOWING_USERS_POSTS_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.DELETE_POST_SUCCESS: {
      const updatedPosts = deleteSinglePost(
        state.posts.ids,
        state.posts.map,
        payload
      );
      const updatedCommunityPosts = deleteSinglePost(
        state.communityPosts.ids,
        state.communityPosts.map,
        payload
      );

      return {
        ...state,
        posts: updatedPosts,
        communityPosts: updatedCommunityPosts,
        postError: null,
        totalPosts: Math.max(0, state.totalPosts - 1),
        totalCommunityPosts: Math.max(0, state.totalCommunityPosts - 1),
      };
    }
    case types.DELETE_POST_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.UPDATE_POST_SUCCESS: {
      const updatedPostsMap = updateSinglePost(state.posts.map, payload);
      const updatedCommunityPostsMap = updateSinglePost(
        state.communityPosts.map,
        payload
      );

      return {
        ...state,
        posts: {
          ...state.posts,
          map: updatedPostsMap,
        },
        communityPosts: {
          ...state.communityPosts,
          map: updatedCommunityPostsMap,
        },
        postError: null,
      };
    }
    case types.UPDATE_POST_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.ADD_COMMENT_FAIL:
      return {
        ...state,
        commentError: payload,
      };

    case types.ADD_COMMENT_FAIL_INAPPROPRIATE:
      return {
        ...state,
        isCommentInappropriate: true,
      };

    case types.CLEAR_COMMENT_FAIL:
      return {
        ...state,
        commentError: null,
        isCommentInappropriate: false,
      };

    case types.LIKE_POST_SUCCESS:
    case types.UNLIKE_POST_SUCCESS: {
      const updatedPostsMap = updateSinglePost(state.posts.map, payload);
      const updatedCommunityPostsMap = updateSinglePost(
        state.communityPosts.map,
        payload
      );

      return {
        ...state,
        posts: {
          ...state.posts,
          map: updatedPostsMap,
        },
        communityPosts: {
          ...state.communityPosts,
          map: updatedCommunityPostsMap,
        },
        postError: null,
      };
    }
    case types.LIKE_POST_FAIL:
    case types.UNLIKE_POST_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.SAVE_POST_SUCCESS:
    case types.UNSAVE_POST_SUCCESS:
    case types.GET_SAVED_POSTS_SUCCESS: {
      const converted = convertPostsToMap(payload || []);
      return {
        ...state,
        savedPosts: converted,
        postError: null,
      };
    }
    case types.SAVE_POST_FAIL:
    case types.UNSAVE_POST_FAIL:
    case types.GET_SAVED_POSTS_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.GET_PUBLIC_POSTS_SUCCESS: {
      const converted = convertPostsToMap(payload || []);
      return {
        ...state,
        publicPosts: converted,
        postError: null,
      };
    }
    case types.GET_PUBLIC_POSTS_FAIL:
      return {
        ...state,
        postError: payload,
      };

    case types.INCREASE_SAVED_BY_COUNT:
      return {
        ...state,
        post:
          state.post && state.post._id === payload
            ? {
                ...state.post,
                savedByCount: state.post.savedByCount + 1,
              }
            : state.post,

        postError: null,
      };
    case types.DECREASE_SAVED_BY_COUNT:
      return {
        ...state,
        post:
          state.post && state.post._id === payload
            ? {
                ...state.post,
                savedByCount: state.post.savedByCount - 1,
              }
            : state.post,

        postError: null,
      };

    default:
      return state;
  }
};

export const getPostsList = (postsState) => {
  if (!postsState || !postsState.ids || !postsState.map) {
    return [];
  }
  return postsState.ids
    .map((id) => postsState.map[id])
    .filter((post) => post !== undefined);
};

export const getPostById = (postsState, postId) => {
  if (!postsState || !postsState.map) {
    return null;
  }
  return postsState.map[postId] || null;
};

export default postsReducer;
