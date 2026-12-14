<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Blogs\Dto;

enum AiModel: string
{
    case GPT_5_6_LUNA = 'gpt-5.6-luna';
    case GPT_5_6_TERRA = 'gpt-5.6-terra';
    case GPT_5_6_SOL = 'gpt-5.6-sol';
    case CLAUDE_SONNET_5 = 'claude-sonnet-5';
    case CLAUDE_OPUS_5 = 'claude-opus-5';
    case MISTRAL_SMALL_LATEST = 'mistral-small-latest';
    case MISTRAL_MEDIUM_LATEST = 'mistral-medium-latest';
    case MISTRAL_LARGE_LATEST = 'mistral-large-latest';
    case ZAI_GLM_5_2 = 'zai-glm-5-2';
}
